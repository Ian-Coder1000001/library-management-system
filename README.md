# Library Management System

A library system with a NestJS backend and a React front end. Patrons can browse and search the catalog, keep a reading list, request books, and book study spaces. Librarians can approve and track borrow requests, mark books returned (the fine is worked out automatically), and manage space bookings. The backend uses PostgreSQL on Neon with Prisma, and the front end is built with Vite and React.

## Tech

- NestJS (Node.js) with Passport and JWT for login
- PostgreSQL on Neon, with Prisma 6
- React (Vite) with React Router
- Vitest for the unit test

## What it can do

**For everyone**
- Browse the catalog with a debounced search (title or author), a genre filter, sorting by title or author, and pages
- Loading skeletons, and error and empty states
- A book detail page
- A reading list that is saved in the browser. If you add books as a guest and then log in, they are merged into your own list

**For patrons (logged in)**
- Register and log in
- Request to borrow every book on the reading list in one click
- See your own borrow requests, fines and bookings on "My requests", and cancel a request that is still waiting
- Book a study space for a date and time. The server refuses a booking that overlaps another one

**For librarians**
- Approve or reject borrow requests, mark them borrowed, overdue or returned
- Manage space bookings and cancel them
- Add, edit and delete books and genres

## How to run it

1. Go into the api folder with `cd api` and run `npm install`
2. Copy `.env.example` to `.env`. Put your own Postgres connection string in `DATABASE_URL` and a long random string in `JWT_SECRET`
3. Run `npx prisma migrate dev` to create the tables
4. Run `npx prisma db seed` to add the sample data (5 genres, 19 books, 2 users and 3 study spaces). It is safe to run more than once
5. Run `npm run start:dev`. The API runs on http://localhost:3000
6. In a second terminal, go into the client folder with `cd client` and run `npm install`
7. The file `client/.env` already points the front end at the API with `VITE_API_URL=http://localhost:3000`
8. Run `npm run dev` and open the address it shows (usually http://localhost:5173)

Other useful commands: `npx prisma studio` to look at the data, and `npm test -- fine-calculator` (from the api folder) to run the fine calculator test.

## Test accounts

These are created by the seed so you can try both roles.

- Librarian: `librarian@example.com` / `Librarian123!`
- Patron: `patron@example.com` / `Patron123!`

New accounts made on the Register page are always patrons.

## API

A Postman collection covering every route is in `docs/postman_collection.json`. Log in as the librarian and as the patron first, and the requests will use the right token automatically.

**Login and users**
- `POST /auth/register` and `POST /auth/login`. Login is limited to 5 attempts a minute
- `GET /users/profile` returns the logged-in user

**Genres and books**
- `GET /genres`, `GET /genres/:id`. Librarians only: `POST /genres`, `PATCH /genres/:id`, `DELETE /genres/:id`
- `GET /books` accepts `genreId`, `search`, `page`, `limit` and `sort` (title or author), and `GET /books/:id`
- Librarians only: `POST /books`, `PATCH /books/:id`, `DELETE /books/:id`

**Borrow requests**
- `POST /borrow-requests`, `GET /borrow-requests/mine`, `PATCH /borrow-requests/:id/cancel`
- Librarians only: `GET /admin/borrow-requests` (can filter with `?status=`) and `PATCH /admin/borrow-requests/:id`

**Space bookings**
- `GET /spaces`, `POST /bookings`, `GET /bookings/mine`, `PATCH /bookings/:id/cancel`
- Librarians only: `GET /admin/bookings` and `PATCH /admin/bookings/:id/cancel`

A Postman collection for the login, genre, book and profile routes is in `docs/postman_collection.json`.

## How borrowing works

A borrow request moves through these statuses:

- REQUESTED, then APPROVED or CANCELLED
- APPROVED, then BORROWED or CANCELLED
- BORROWED, then RETURNED or OVERDUE
- OVERDUE, then RETURNED

Any other jump gets a 400 error. Approving a request reserves one copy of the book (and fails with a 409 if no copies are left). Returning the book, or cancelling an approved request, puts the copy back.

When a request becomes BORROWED the due date is set 14 days ahead. When it is marked RETURNED the server works out the fine from the saved due date: 10 for every day late, and a part of a day counts as a whole day. The fine is never taken from the client, so a patron can't send `fineAmount: 0`. The calculation is a small pure function in `fine-calculator.ts` with its own unit test.

## How booking works

Before a booking is saved, the server looks for a confirmed booking for the same space and date that overlaps. Two bookings overlap when the existing one starts before the new one ends and ends after the new one starts. So 10:00 to 11:00 blocks 10:30 to 11:30, but 11:00 to 12:00 is fine. A clash gives a 409 with the message "This space is already booked for that time". Cancelled bookings do not block a slot.

## Schema Decisions

**Why Book points to Genre instead of having the genre inside the book**

Each book has a `genreId` that points to a row in the Genre table. I didn't just write the genre name inside every book.

My main reason is that one genre has lots of books. If every book had its own copy of the name, "Fantasy" would be saved over and over. One spelling mistake would then make a second genre by accident, like "Sci-Fi" and "Science Fiction" for the same thing. With a reference, the genre is stored in one place, and if I want to rename it I change one row and every book gets the new name.

The second reason is that the database checks it for me. I can't add a book with a genre that doesn't exist, and I can't delete a genre that still has books. It also makes it easy to ask for all the books in a genre, because I only have to filter by `genreId`.

**Other choices**

- Role is an enum, so a user can only be PATRON or LIBRARIAN. PATRON is the default.
- `isbn` is unique because two books shouldn't have the same one. The seed also uses it to avoid adding duplicates.
- A book has `totalCopies` and `availableCopies`. The library might own 3 copies while only 1 is on the shelf, and borrowing uses this number.
- Genre has a unique `slug` as well as a unique name, so it can go in a URL later.

**Borrow requests**

- The status is an enum (BorrowStatus). A plain string would let a typo like "Returned" slip in and quietly break the filters. With an enum, TypeScript and Postgres both refuse it.
- A request is a record of what happened, so it keeps a copy of the book's title and author (`bookTitle` and `bookAuthor`) as well as the `bookId`. The history doesn't change if the book is edited later.
- A book that has borrow history can't be deleted. The server answers with a 409 instead.

**Bookings**

- A booking has a space, a date saved as text like `2026-12-31`, and start and end times saved as text like `09:30`. I used text because it matches what the form sends, and times written with two digits compare correctly in order.
- The status is an enum (BookingStatus) with CONFIRMED and CANCELLED, and a booking is cancelled instead of deleted so the history stays.

**Review model (extra task)**

A review has a rating, an optional comment, and points to both a Book and a User. I made the book and user pair unique so one person can't review the same book twice.

**Prisma compared to a document database**

The big difference is that the relationship is written in the schema and the database enforces it. In MongoDB I would probably have just put the genre name inside each book without thinking about it. In Prisma I had to decide at the start that Genre is its own table. It was more work at first but it feels safer.

## What I learned

- How a NestJS project is organised, and how dependency injection gives `PrismaService` to the classes that need it.
- How `schema.prisma` turns into real tables when you run a migration.
- A seed script should be safe to run twice, so I used `upsert`.
- How login and checking a token are different. Login happens once and makes the token. After that a guard checks the token on every protected request, and a second guard checks the role.
- Why the server must be the one to decide things like fines and booking clashes. Hiding a button or a page in React is only for convenience.
- Problems I ran into: `ts-node` wasn't installed, so the seed failed and I switched to `tsx`. `node_modules` was being tracked by git, so I added a `.gitignore` and removed it. The editor showed red lines on my imports until I added `.js` to them. And the API wouldn't start because an old copy was still using port 3000.