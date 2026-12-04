# Deployment

The project runs in three places:

| Part | Host | Folder |
|---|---|---|
| Database | Neon (PostgreSQL) | none |
| API | Render (Web Service) | `api/` |
| Website | Vercel | `client/` |

The order matters: the database first, then the API, then the website, and finally the API's CORS setting needs the website's address.

## 1. Database (Neon)

1. Create a project on neon.tech and copy the **connection string** (`postgresql://...?sslmode=require`).
2. Use the direct (non-pooled) connection string. Migrations can hang on a pooled one.
3. The database already has the tables and the seed data from local development. For a fresh database, run these from `api/` with that database's `DATABASE_URL` in `.env`:
   ```
   npx prisma migrate deploy
   npx prisma db seed
   ```

**`migrate dev` and `migrate deploy` are different.** `migrate dev` is for local work and can reset a database. `migrate deploy` only applies migrations that already exist, so it is the one to use against production.

## 2. API (Render)

1. On render.com choose **New**, then **Web Service**, and connect the GitHub repository.
2. Settings:

   | Setting | Value |
   |---|---|
   | Root Directory | `api` |
   | Runtime | Node |
   | Build Command | `npm install --include=dev && npx prisma generate && npm run build` |
   | Start Command | `npx prisma migrate deploy && npm run start:prod` |
   | Instance type | Free |
   | Health Check Path | `/` |

3. Environment variables:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Neon connection string |
   | `JWT_SECRET` | a new long random string (not the one used on the laptop) |
   | `NODE_VERSION` | the version from `node -v` on the development machine |
   | `CLIENT_URL` | added in step 4, after the website exists |

4. Deploy. When the log says `Nest application successfully started`, open `https://library-api-6yij.onrender.com/spaces`. It should show the 3 study spaces.

Why the build command looks like this:
- `npm install --include=dev` makes sure the build tools (the Nest CLI and TypeScript) are installed, because Render skips dev dependencies by default.
- `npx prisma generate` is required. The Prisma Client is generated code and is not stored in git, so without this step the app crashes as soon as it starts.

## 3. Website (Vercel)

1. On vercel.com choose **Add New Project** and import the repository.
2. Set **Root Directory** to `client`. Vercel detects Vite (build command `npm run build`, output folder `dist`).
3. Add the environment variable `VITE_API_URL` with the Render address (no slash at the end).
4. Deploy.

`client/vercel.json` sends every path to `index.html`. Without it, refreshing a deep link like `/books/3` shows a Vercel 404, because that file does not exist on the server. React Router needs to handle the path in the browser.

## 4. Lock down CORS

The API reads the allowed website from `CLIENT_URL` (in `api/src/main.ts`). While it is empty, every origin is allowed, which is fine locally. After the website is live:

1. In Render, set `CLIENT_URL` to the exact Vercel address, with no slash at the end. More than one address can be separated with commas.
2. Let Render redeploy, then open the website and check that books still load.

## 5. Checks after deploying

- [ ] `https://library-api-6yij.onrender.com/spaces` shows JSON
- [ ] The website loads books, and the genre filter and search work
- [ ] Refreshing `/books/1` on the website does not give a 404
- [ ] Logging in as the patron and as the librarian works (the browser console has no CORS error)
- [ ] A borrow request can be made and approved
- [ ] A booking overlap shows "This space is already booked for that time"
- [ ] A review can be posted and shows on the book page

## Common problems and fixes

| Symptom | Cause | Fix |
|---|---|---|
| Browser console says "blocked by CORS policy" | `CLIENT_URL` is missing, has a typo, or ends with a slash | Set it to the exact website address and redeploy the API |
| The API crashes right after starting on Render | The Prisma Client was not generated | Make sure the build command includes `npx prisma generate` |
| "nest: not found" during the build | Dev dependencies were skipped | Use `npm install --include=dev` |
| Refreshing a page on the website gives 404 | No rewrite rule | Keep `client/vercel.json` in the `client` folder |
| Everything is slow for the first request | The free Render plan sleeps when idle | Open the API address once to wake it, before a demo |
| `migrate deploy` hangs | A pooled Neon connection string | Use the direct connection string |
| "invalid signature" when logging in | `JWT_SECRET` changed after tokens were made | Log in again |

## Issues resolved while building the project

These are real problems met during development, and how they were fixed:

| Problem | Fix |
|---|---|
| The seed failed with `spawn ts-node ENOENT` | `ts-node` was not installed in the new Nest version. Switched the seed command to `tsx` |
| `node_modules` and build files showed up in `git status` | There was no `.gitignore` at first. Added one and removed the files from tracking with `git rm --cached` |
| Red errors on every import in the editor | The project uses the modern module setting, which needs `.js` at the end of relative imports. Added the extension to every import |
| `EADDRINUSE: port 3000 already in use` | An older copy of the API was still running. Stopped it, then started again |
| The deployed login route could be hammered | Added a 5 attempts a minute limit with `@nestjs/throttler`, and `trust proxy` so the limit sees each visitor's real address behind Render |

## Issues hit during the live deployment

**The website showed a CORS error and no books loaded.**

- **What I saw:** the browser console said the request was blocked by CORS policy, and the requests were going to an address with two slashes (`.../` then `/genres`) that answered 404.
- **Cause:** the `VITE_API_URL` setting on Vercel ended with a slash. The API has no route for a double-slash path, so it answered 404, and the browser reports that reply as a CORS error because the reply has no CORS header.
- **Fix:** I removed the slash from the setting and redeployed. Vite reads the setting when it builds the site, so changing it does nothing until the site is rebuilt. I also changed `client/src/api.js` to remove any slash at the end of the address, so this cannot happen again.
