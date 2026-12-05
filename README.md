# Library Management System

A full-stack library system that helps people find and borrow books, keep a reading list, book quiet study spaces and review what they read. Librarians get tools to manage the catalog, borrow requests and bookings from one place.

**Supporting UN Sustainable Development Goal 4: Quality Education.** Libraries are one of the few places where anyone can learn for free. This project makes a library easier to search, borrow from and study in, so that more people can use it. See [SDG alignment](#sdg-alignment) below.

## Live demo

- Website: https://library-management-systeme.vercel.app
- API: https://library-api-6yij.onrender.com (try `/spaces`)
- Demo video (5 to 7 minutes): https://www.youtube.com/watch?v=l__T04-p4pQ

The API is on a free plan and goes to sleep when nobody uses it. The first request after a break can take about a minute.

**Demo accounts**

| Role | Email | Password |
|---|---|---|
| Librarian | `librarian@example.com` | `Librarian123!` |
| Patron | `patron@example.com` | `Patron123!` |

New accounts made on the Register page are always patrons.

## Screenshots

| | |
|---|---|
| ![Catalog with search, filters and star ratings](docs/screenshots/01-catalog.png) **Catalog** | ![Book page with reviews](docs/screenshots/02-book-reviews.png) **Book page and reviews** |
| ![Reading list](docs/screenshots/03-reading-list.png) **Reading list** | ![My requests](docs/screenshots/04-my-requests.png) **My requests and fines** |
| ![Space booking conflict](docs/screenshots/05-booking-conflict.png) **Booking conflict message** | ![Librarian borrow requests](docs/screenshots/06-admin-requests.png) **Librarian: borrow requests** |
| ![Librarian manage books](docs/screenshots/07-admin-books.png) **Librarian: manage books** | ![Phone layout](docs/screenshots/08-mobile.png) **Phone layout** |

## Features

**For everyone**
- Browse the catalog with live search (by title or author, with a short delay while you type), a genre filter, sorting by title or author, and pages
- Loading skeletons, and clear error and empty states
- A book detail page with availability and reviews
- A reading list saved in the browser. If you build one as a guest and then log in, it is merged into your account

**For patrons (logged in)**
- Register and log in (passwords are hashed, and login uses a JWT)
- Request to borrow every book on the reading list in one click
- "My requests" shows each request's status, due date and fine, and lets you cancel a request that is still waiting
- Book a study space for a date and time. The server refuses a booking that overlaps another one
- Write one star rating and review per book, and delete your own

**For librarians**
- Approve, reject and track borrow requests (REQUESTED, APPROVED, BORROWED, OVERDUE, RETURNED, CANCELLED)
- Mark a book returned and the fine is worked out automatically
- Manage space bookings and cancel them
- Add, edit and delete books, and delete any review

**Advanced feature: book reviews and star ratings.** Patrons rate a book from 1 to 5 stars and can leave a comment. The average rating and review count appear on the catalog cards and the book page. A person can review a book once, and librarians can remove any review.

## SDG alignment

The project supports **SDG 4: Quality Education** (ensure inclusive and equitable quality education and promote lifelong learning opportunities for all).

| Feature | How it helps |
|---|---|
| Search, filters and sorting | Makes knowledge easier to find |
| Reading list | Lets learners plan what to study next |
| Borrow requests and fines | Shares a limited number of copies fairly, and encourages books to come back for the next reader |
| Study space booking | Gives learners a quiet place to study, with no double-booking |
| Reviews and ratings | Lets readers recommend books to each other |
| Librarian tools | Lets staff keep the library running smoothly |

## Tech stack

- **Backend:** NestJS (TypeScript), Passport and JWT for login, class-validator for input checks, `@nestjs/throttler` for the login rate limit
- **Database:** PostgreSQL (hosted on Neon) with Prisma 6
- **Frontend:** React (Vite) with React Router, using Context and `useReducer` for state
- **Testing:** Vitest and Supertest
- **Hosting:** Render (API), Vercel (website), Neon (database)

## How the important rules work

- **Fines are worked out on the server.** When a book is marked returned, the server compares the saved due date with the current time: 10 for every day late, and part of a day counts as a whole day. A `fineAmount` sent by the browser is ignored. The calculation is a small pure function in `api/src/borrow-requests/fine-calculator.ts`.
- **Bookings cannot overlap.** Before saving, the server looks for a confirmed booking for the same space and date that starts before the new one ends and ends after the new one starts. A clash gives a 409 error.
- **Roles are checked on the server.** Librarian routes use `JwtAuthGuard` and `RolesGuard`. Hiding a page in React is only a convenience.
- **Copies stay correct.** Approving a request reserves one copy in a single guarded database update, so two librarians cannot approve the last copy. Returning a book puts it back.

## Project structure

```
library-management-system/
├── api/                      NestJS backend
│   ├── prisma/               schema, migrations and the seed script
│   ├── src/
│   │   ├── auth/             register, login, JWT strategy and guards
│   │   ├── books/  genres/   catalog
│   │   ├── borrow-requests/  requests, status flow and the fine calculator
│   │   ├── bookings/         spaces and bookings
│   │   ├── reviews/          reviews and star ratings (advanced feature)
│   │   └── users/            profile
│   └── test/                 end-to-end tests
├── client/                   React frontend
│   └── src/                  components, pages, context
├── docs/                     Postman collection, demo script and screenshots
├── DEPLOYMENT.md
├── CONTRIBUTIONS.md
└── README.md
```

## Run it on your own computer

You need Node.js (version 20 or newer) and a PostgreSQL database. A free one from [Neon](https://neon.tech) works well.

**1. The API**
```
cd api
npm install
cp .env.example .env
```
Open `.env` and set:
- `DATABASE_URL` to your Postgres connection string
- `JWT_SECRET` to a long random string, for example from `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

Then:
```
npx prisma migrate dev
npx prisma db seed
npm run start:dev
```
The seed adds 5 genres, 19 books, 2 demo users and 3 study spaces, and it is safe to run more than once. The API runs on http://localhost:3000.

**2. The website** (in a second terminal)
```
cd client
npm install
npm run dev
```
`client/.env` already holds `VITE_API_URL=http://localhost:3000`. Open the address Vite prints (usually http://localhost:5173).

## Environment variables

| Where | Name | What it is |
|---|---|---|
| api | `DATABASE_URL` | Postgres connection string |
| api | `JWT_SECRET` | Secret used to sign login tokens |
| api | `CLIENT_URL` | Address of the deployed website, used for CORS. Leave it empty on your own computer |
| api | `PORT` | Optional. Defaults to 3000 |
| client | `VITE_API_URL` | Address of the API |

## Tests

From the `api` folder:
```
npm test            # unit tests
npm run test:e2e    # end-to-end tests
```
There are more than 130 automated tests. They cover the riskiest logic:
- **Roles:** every protected route answers 401 without a login, every librarian route answers 403 for a patron, and a made-up token is rejected
- **Booking conflicts:** every kind of overlap is refused, and touching times, other days and other rooms are allowed
- **Fines:** the calculator, and the proof that the server decides the fine
- **Borrowing:** the status rules, the copy count, and the rule that the last copy cannot be approved twice
- **Reviews and login:** the one-review rule, who can delete what, and the login rate limit

The end-to-end tests start the real app (routes, guards and validation) with a small in-memory stand-in for the database, so they are fast and never touch real data.

## API overview

| Area | Routes |
|---|---|
| Auth | `POST /auth/register`, `POST /auth/login` (5 attempts a minute), `GET /users/profile` |
| Genres | `GET /genres`, `GET /genres/:id`. Librarian: `POST`, `PATCH`, `DELETE` |
| Books | `GET /books` (`genreId`, `search`, `page`, `limit`, `sort`), `GET /books/:id`. Librarian: `POST`, `PATCH`, `DELETE` |
| Reviews | `GET /books/:id/reviews`, `POST /books/:id/reviews`, `DELETE /reviews/:id` |
| Borrow requests | `POST /borrow-requests`, `GET /borrow-requests/mine`, `PATCH /borrow-requests/:id/cancel`. Librarian: `GET /admin/borrow-requests`, `PATCH /admin/borrow-requests/:id` |
| Bookings | `GET /spaces`, `POST /bookings`, `GET /bookings/mine`, `PATCH /bookings/:id/cancel`. Librarian: `GET /admin/bookings`, `PATCH /admin/bookings/:id/cancel` |

A Postman collection covering every route is in `docs/postman_collection.json`. Log in as the librarian and as the patron first, and the requests will use the right token automatically.

## Schema decisions

**Why Book points to Genre instead of having the genre inside the book.** Each book has a `genreId` that points to a row in the Genre table, with a `@relation`. One genre has lots of books, so if every book kept its own copy of the name, "Fantasy" would be saved again and again, and one spelling mistake would quietly make a second genre. With a reference the genre lives in one place, and renaming it is one change. The database also checks it: a book cannot use a genre that does not exist, and a genre that still has books cannot be deleted. Asking for all the books in a genre is just a filter on `genreId`.

**Other choices**
- Roles and statuses are enums (`Role`, `BorrowStatus`, `BookingStatus`). A plain string would let a typo like "Returned" slip in and quietly break the filters. An enum is checked by both TypeScript and Postgres.
- A borrow request keeps a copy of the book's title and author, as well as the `bookId`, so the history does not change if the book is edited later. A book with borrow history cannot be deleted.
- Bookings store the date as text like `2026-12-31` and the times as text like `09:30`. That matches what the form sends, and times written with two digits compare correctly.
- `isbn` and `email` are unique. A review has a unique pair of book and user, so nobody can review a book twice.
- Compared with a document database: here the relationship is written in the schema and the database enforces it.

## Known limitations

- The booking overlap check looks first and then saves. Two people sending the same slot at the same instant could both pass. A database-level rule would close this gap.
- The login token is kept in the browser's local storage, and it lasts one day.
- The deployed app shares one database between development and production, and it uses free plans, so it can be slow after a quiet period.
- Payment of fines is not part of this version.

## Deployment and contributions

- How it was deployed, and the problems solved along the way: [DEPLOYMENT.md](DEPLOYMENT.md)
- Who built what: [CONTRIBUTIONS.md](CONTRIBUTIONS.md)
- Script for the demo video: [docs/DEMO-SCRIPT.md](docs/DEMO-SCRIPT.md)
