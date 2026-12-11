# Week 10 Answers

## Why does "find a booking first, then create" not pass the double-click test?

A double click sends two requests at almost the same moment. Both requests run the check "does this student already have a booking for this event?" before either of them has saved anything, so both find nothing, both pass the check, and both create a booking. The check and the insert are two separate steps, and the other request can slip in between them. A unique constraint on (userId, eventId) is checked by the database itself, as part of the insert, so only one of the two inserts can succeed. The other one fails with P2002, the transaction is rolled back (the seats are not taken), and the service answers 409 "You already booked this event".

## What each part of this week tests

- **Unit tests (Part A):** the services are tested alone, with a fake PrismaService. They check what the service asks the database to do and which errors it throws, so they run in milliseconds and need no database.
- **Component tests (Part B):** the Vue event page is tested through the whole app (router and Pinia) with a fake API. They check what the user sees and what the app sends (only the seats, plus the Authorization header).
- **Test first (Part C):** the two e2e tests for "one booking per student per event" were written before the code. The unique constraint in the schema and the P2002 catch in BookingsService make them pass.
