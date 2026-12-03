import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestApp } from "./helpers/test-app.js";

describe("Borrow requests, fines and copies (e2e)", () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const request = (bookId: number, token = ctx.tokens.patron) =>
    ctx.http.post("/borrow-requests").set(ctx.bearer(token)).send({ bookId });
  const setStatus = (id: number, status: string) =>
    ctx.http.patch(`/admin/borrow-requests/${id}`).set(ctx.bearer(ctx.tokens.librarian)).send({ status });
  const copies = (bookId: number) => ctx.db.books.find((book) => book.id === bookId)!.availableCopies;

  it("creates a request that starts as REQUESTED with a copy of the title and author", async () => {
    const res = await request(10);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ status: "REQUESTED", bookTitle: "Dune", bookAuthor: "Herbert", userId: 2 });
  });

  it("rejects a second open request for the same book (409), an unknown book (404) and a bad id (400)", async () => {
    expect((await request(10)).status).toBe(409);
    expect((await request(999)).status).toBe(404);
    const bad = await ctx.http.post("/borrow-requests").set(ctx.bearer(ctx.tokens.patron)).send({ bookId: "x" });
    expect(bad.status).toBe(400);
  });

  it("rejects a jump the lifecycle does not allow", async () => {
    expect((await setStatus(1, "BORROWED")).status).toBe(400);
    expect((await setStatus(1, "LOST")).status).toBe(400);
    expect((await setStatus(999, "APPROVED")).status).toBe(404);
  });

  it("approving takes a copy, and the last copy cannot be approved twice", async () => {
    expect((await setStatus(1, "APPROVED")).status).toBe(200);
    expect(copies(10)).toBe(0);
    await request(10, ctx.tokens.patron2); // second request, id 2, for the same single copy
    expect((await setStatus(2, "APPROVED")).status).toBe(409);
  });

  it("sets a due date about 14 days ahead when borrowed", async () => {
    const res = await setStatus(1, "BORROWED");
    const days = (new Date(res.body.dueDate).getTime() - Date.now()) / 86_400_000;
    expect(Math.round(days)).toBe(14);
  });

  it("works out the fine on the server and ignores a fineAmount sent by the client", async () => {
    // pretend the book is 2.5 days overdue
    ctx.db.borrowRequests.find((r) => r.id === 1)!.dueDate = new Date(Date.now() - 2.5 * 86_400_000);
    const res = await ctx.http
      .patch("/admin/borrow-requests/1")
      .set(ctx.bearer(ctx.tokens.librarian))
      .send({ status: "RETURNED", fineAmount: 9999 });
    expect(res.status).toBe(200);
    expect(res.body.fineAmount).toBe(30); // 3 started days x 10
    expect(res.body.returnDate).toBeTruthy();
    expect(copies(10)).toBe(1); // the copy is back on the shelf
  });

  it("a returned request cannot be changed again", async () => {
    expect((await setStatus(1, "CANCELLED")).status).toBe(400);
  });

  it("an on-time return has no fine", async () => {
    const made = await request(11);
    for (const status of ["APPROVED", "BORROWED"]) await setStatus(made.body.id, status);
    const res = await setStatus(made.body.id, "RETURNED");
    expect(res.body.fineAmount).toBe(0);
  });

  it("an overdue book can still be returned, with a fine", async () => {
    const made = await request(11);
    for (const status of ["APPROVED", "BORROWED", "OVERDUE"]) await setStatus(made.body.id, status);
    ctx.db.borrowRequests.find((r) => r.id === made.body.id)!.dueDate = new Date(Date.now() - 4.2 * 86_400_000);
    const res = await setStatus(made.body.id, "RETURNED");
    expect(res.body.fineAmount).toBe(50); // 5 started days x 10
  });

  describe("cancelling", () => {
    it("a patron cannot cancel someone else's request", async () => {
      const made = await request(11);
      const res = await ctx.http.patch(`/borrow-requests/${made.body.id}/cancel`).set(ctx.bearer(ctx.tokens.patron2));
      expect(res.status).toBe(404);
    });

    it("a patron can cancel their own waiting request, but only once", async () => {
      const made = await request(11, ctx.tokens.patron2);
      const first = await ctx.http.patch(`/borrow-requests/${made.body.id}/cancel`).set(ctx.bearer(ctx.tokens.patron2));
      const second = await ctx.http.patch(`/borrow-requests/${made.body.id}/cancel`).set(ctx.bearer(ctx.tokens.patron2));
      expect(first.status).toBe(200);
      expect(second.status).toBe(409);
    });

    it("cancelling an approved request gives the copy back", async () => {
      const made = await request(11, ctx.tokens.patron2);
      await setStatus(made.body.id, "APPROVED");
      const before = copies(11);
      await setStatus(made.body.id, "CANCELLED");
      expect(copies(11)).toBe(before + 1);
    });
  });

  it("'my requests' only shows the logged-in patron's own", async () => {
    const res = await ctx.http.get("/borrow-requests/mine").set(ctx.bearer(ctx.tokens.patron2));
    expect(res.status).toBe(200);
    expect(res.body.every((r: { userId: number }) => r.userId === 3)).toBe(true);
  });

  it("the librarian list can be filtered by status, and a bad status is a 400", async () => {
    const ok = await ctx.http.get("/admin/borrow-requests?status=RETURNED").set(ctx.bearer(ctx.tokens.librarian));
    expect(ok.status).toBe(200);
    expect(ok.body.every((r: { status: string }) => r.status === "RETURNED")).toBe(true);
    const bad = await ctx.http.get("/admin/borrow-requests?status=BOGUS").set(ctx.bearer(ctx.tokens.librarian));
    expect(bad.status).toBe(400);
  });
});
