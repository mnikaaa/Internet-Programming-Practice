import { Test } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { EventsService } from './events.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';
import { anEvent, club, organiser } from '../testing/fixtures.js';
import type { CreateEventDto } from './dto/create-event.dto.js';

describe('EventsService', () => {
  let service: EventsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const moduleRef = await Test.createTestingModule({
      providers: [EventsService, { provide: PrismaService, useValue: prisma }],
    }).compile();
    service = moduleRef.get(EventsService);
  });

  describe('findAll', () => {
    it('without filters: all events, soonest first', async () => {
      prisma.event.findMany.mockResolvedValue([]);
      await service.findAll();
      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { category: undefined },
        orderBy: { startsAt: 'asc' },
      });
    });

    it('search looks in the title and the location, ignoring case and spaces around it', async () => {
      prisma.event.findMany.mockResolvedValue([]);

      await service.findAll({ search: '  LAB ' });

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: {
          category: undefined,
          OR: [
            { title: { contains: 'LAB', mode: 'insensitive' } },
            { location: { contains: 'LAB', mode: 'insensitive' } },
          ],
        },
        orderBy: { startsAt: 'asc' },
      });
    });

    it('an empty search is no search', async () => {
      prisma.event.findMany.mockResolvedValue([]);

      await service.findAll({ search: '   ' });

      expect(prisma.event.findMany).toHaveBeenCalledWith({
        where: { category: undefined },
        orderBy: { startsAt: 'asc' },
      });
    });
  });

  it('create sets the organiser from the logged-in user', async () => {
    const dto: CreateEventDto = {
      title: 'Pitch Night',
      category: 'social',
      startsAt: '2026-12-01T18:00:00.000Z',
      location: 'Hall',
      capacity: 50,
    };
    prisma.event.create.mockResolvedValue(anEvent());

    await service.create(dto, organiser);

    expect(prisma.event.create).toHaveBeenCalledWith({
      data: { ...dto, organiserId: organiser.id },
    });
  });

  it('findOne returns the event, or 404', async () => {
    prisma.event.findUnique.mockResolvedValue(anEvent());
    await expect(service.findOne(2)).resolves.toEqual(anEvent());

    prisma.event.findUnique.mockResolvedValue(null);
    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
  });

  describe('update and remove: only the event’s own organiser', () => {
    it('the owner may update', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent({ organiserId: 1 }));
      prisma.event.update.mockResolvedValue(anEvent({ title: 'New title' }));

      await service.update(2, { title: 'New title' }, organiser);

      expect(prisma.event.update).toHaveBeenCalledWith({
        where: { id: 2 },
        data: { title: 'New title' },
      });
    });

    it('the owner may delete', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent({ organiserId: 1 }));

      await service.remove(2, organiser);

      expect(prisma.event.delete).toHaveBeenCalledWith({ where: { id: 2 } });
    });

    it('another organiser gets 403 and nothing is written', async () => {
      prisma.event.findUnique.mockResolvedValue(anEvent({ organiserId: 1 }));

      await expect(
        service.update(2, { title: 'Hacked' }, club),
      ).rejects.toThrow(ForbiddenException);
      await expect(service.remove(2, club)).rejects.toThrow(ForbiddenException);
      expect(prisma.event.update).not.toHaveBeenCalled();
      expect(prisma.event.delete).not.toHaveBeenCalled();
    });

    it('a missing event is 404 before any ownership check', async () => {
      prisma.event.findUnique.mockResolvedValue(null);

      await expect(service.update(99, { title: 'x' }, club)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.event.update).not.toHaveBeenCalled();
    });
  });
});
