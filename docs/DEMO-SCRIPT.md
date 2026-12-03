# Demo video script (5 to 7 minutes)

Aim for about **6:30**. Speak slowly and in your own words. The lines below are only a guide.

## Before you press record

- [ ] Wake the API: open `https://YOUR-API.onrender.com/spaces` and wait for it to load (the free plan sleeps)
- [ ] Open the live website in a clean browser window (a private window is good), zoom the browser to about 110%
- [ ] Open in other tabs: Prisma Studio (`npx prisma studio` in `api/`), your terminal in `api/`, and the GitHub repository
- [ ] Close notifications. On a Mac, press `Cmd + Shift + 5` to record the screen with the microphone on
- [ ] Reset the demo data so it looks clean: in Prisma Studio delete old test rows from **BorrowRequest**, **Booking** and **Review**
- [ ] Have two accounts ready: librarian `librarian@example.com` / `Librarian123!` and patron `patron@example.com` / `Patron123!`
- [ ] Choose a booking date in the future, for example tomorrow

## Timeline

| Time | What to show | What to say |
|---|---|---|
| 0:00 to 0:30 | The home page | "This is a library management system. It supports UN Sustainable Development Goal 4, Quality Education, by making it easier for people to find books, borrow them and get a quiet place to study." Scroll to the footer and the SDG badge. |
| 0:30 to 1:30 | The catalog | Type in the search box (point out it waits until you stop typing). Pick a genre. Change the sort to Author. Refresh the page with `Cmd + Shift + R` to show the loading skeletons. Click a book. "Each book shows its availability and reviews." |
| 1:30 to 2:15 | Reading list (as a guest) | Add two books. Point at the badge in the top bar. Refresh to show it stays. "It's saved in the browser, and when I log in it joins my account." |
| 2:15 to 3:15 | Login and borrowing (patron) | Log in as the patron. Show the list merge (the badge count). Open Reading list and click **Request to borrow all**. Open **My requests** and show REQUESTED. |
| 3:15 to 4:30 | The librarian side and the fine | Log out and log in as the librarian. Open **Manage requests**. Click **Approve**, then **Mark borrowed**. "The due date is 14 days away." Switch to Prisma Studio, change that request's `dueDate` to 3 days ago and save. Back on the site, refresh and click **Mark returned**. "The server worked out the fine. The browser never sends it, so a patron can't change it." |
| 4:30 to 5:15 | Booking and the conflict rule | As the patron, open **Book a space**. Book Room A tomorrow 10:00 to 11:00. Then try 10:30 to 11:30 and read the red message aloud. Then book 11:00 to 12:00 and show it works. "The server checks for overlaps." |
| 5:15 to 5:50 | The advanced feature: reviews | Open a book. Click four stars, write a comment and submit. Show the average and the stars on the catalog card. "A person can only review a book once. Librarians can remove any review." |
| 5:50 to 6:20 | Admin pages and tests | As the librarian, flash **Manage books** and **Manage bookings**. Switch to the terminal, run `npm test`, then `npm run test:e2e`, and show them passing. "The tests cover role checks, booking conflicts and fines." |
| 6:20 to 6:45 | Code and deployment | Briefly show `roles.guard.ts` and the overlap query in `bookings.service.ts` on GitHub. Mention it is live on Render and Vercel with a Neon database. |
| 6:45 to 7:00 | Close | "Thank you. The code, the README and the deployment notes are in the repository." |

## Tips

- If something goes wrong, keep going or cut and start the section again. You can trim the video afterwards.
- Do not read the table out loud. Say what each step does in your own words.
- Keep the mouse movements slow, so viewers can follow.
- Upload the finished video to YouTube (set to Unlisted), Loom, or Google Drive (set to "Anyone with the link can view"), and check the link in a private window before you submit it.
- Put the link in the README, and in the Google Doc.

## If asked questions (demo day)

- **Why a separate backend check for roles?** Hiding a page in React only helps the user. Anyone can call the API directly, so the `RolesGuard` on the server is the real protection.
- **Why is the fine calculated on the server?** So a patron can't send `fineAmount: 0`.
- **What is the overlap rule?** Two bookings overlap when the existing one starts before the new one ends AND ends after the new one starts.
- **Why unit tests and end-to-end tests?** A unit test checks one function alone. An end-to-end test sends a real request through the guards and validation, and it is the only kind that would notice a missing guard.
- **What would you improve?** A database-level rule against overlapping bookings, fine payment, and email reminders for due dates.
