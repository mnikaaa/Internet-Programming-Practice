# Week 7 Answers

## 1. Why does Booking have eventId but Event has no bookingIds?

A database column holds one value, not a list, so the "many" side of a 1-N relation stores the foreign key. Each Booking row says which event it belongs to with eventId, and the database can find all bookings of an event by looking up that column (the index on eventId makes it fast). The bookings field on Event in the Prisma schema is only a virtual relation field for the client, so it does not create a column.

## 2. Why keep booked, and how does it stay correct?

booked is a stored copy of SUM(seats) over the bookings. It lets the events list show the seats left without counting the bookings of every event on every request. It stays correct only if the code changes it in the same transaction as the booking is created or deleted, and nowhere else: increment when booking (with the condition that the seats fit), decrement when cancelling.

## 3. migrate dev versus generate

prisma migrate dev compares schema.prisma with the migrations, writes a new SQL migration file and runs it, so it changes the database. prisma generate only rebuilds the typed client in src/generated from the schema and does not touch the database.

## 4. A page with 20 events and their bookings: 1 query versus 21

That is the N+1 problem: one query loads the 20 events, then the code runs one more query per event to load its bookings, so 1 + 20 = 21 queries. With include, as in findMany({ include: { bookings: true } }), Prisma loads all the bookings together with the events in a small fixed number of queries, however many events there are.

## 5. Two students book the last seat at the same moment

With read-check-update, both requests read booked = 29 of 30, both check in JavaScript that one more seat fits, and both write the new value and create a booking, so two seats are sold for one seat left. With the conditional updateMany, the check and the change are one SQL statement (UPDATE ... SET booked = booked + 1 WHERE id = ? AND booked <= capacity - 1), and PostgreSQL locks the row while it updates it. The second request waits, then re-checks the condition against the new value, finds it false, updates 0 rows, and the code answers 409.
