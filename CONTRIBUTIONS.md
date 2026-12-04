# Contributions

## How this project was done

This capstone was done **individually**. The academy allowed solo work because of the time available, so one person played every role (team lead, backend, frontend, QA and deployment).

**Developer:** Ian Shimenga

## What I did

- Decided what the project should do, using the course notes and the assignment briefs from each week
- Set up the tools and accounts: Node.js, Git and GitHub, the Neon database, and the Render and Vercel hosting
-| Database schema and seed (Week 1) | Schema, seed script, README | Created the database, ran migrations, fixed the seed and git problems |
| Books, genres, auth and roles (Week 2) | Controllers, services, DTOs, guards, Postman collection | Tested every route, fixed import and setup errors |
| Catalog and search UI (Week 3) | React components and styling | Tested search, filters and the loading and error states |
| Reading list and login UI (Week 4) | Context, forms and protected routes | Tested the flows, including the guest list merge |
| Borrowing, fines and bookings (Week 5) | Models, services, admin pages and fine calculator | Ran the migration, tested the full lifecycle and the late fine |
| Capstone: reviews, admin books, SDG pages, tests and docs | Code, unit tests, e2e tests and documents | Ran the tests, deployed, took screenshots, recorded the demo |

- Ran the project on my own computer every week and tested each feature by hand in the browser and in Postman, including the failure cases (wrong password, overlapping bookings, late fines, patron trying a librarian page)
- Ran the database migrations and the seed script
- Found and fixed the problems that came up along the way (see "Issues resolved while building the project" in [DEPLOYMENT.md](DEPLOYMENT.md))
- Committed and pushed the work to GitHub in small, named commits, and used feature branches and pull requests for the final changes
- Deployed the API and the website, set the environment variables, and checked the live version
- Took the screenshots and recorded the demo video



## Git workflow

There was one contributor, so there was no code review by a teammate. For the final changes I used feature branches and pull requests anyway (reviewing my own changes on the "Files changed" page before merging), to keep `main` always in a working state.

## Peer evaluation

Not applicable, because this was an individual project.
