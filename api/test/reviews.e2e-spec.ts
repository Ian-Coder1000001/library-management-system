import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestApp } from "./helpers/test-app.js";

describe("Book reviews and star ratings (e2e)", () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const review = (body: object, token = ctx.tokens.patron, bookId = 10) =>
    ctx.http.post(`/books/${bookId}/reviews`).set(ctx.bearer(token)).send(body);

  it("starts with no reviews and an average of 0", async () => {
    const res = await ctx.http.get("/books/10/reviews");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ average: 0, count: 0, reviews: [] });
  });

  it("lets a patron review a book", async () => {
    const res = await review({ rating: 4, comment: "Loved it" });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ rating: 4, comment: "Loved it", userId: 2, bookId: 10 });
  });

  it("only lets a person review the same book once (409)", async () => {
    expect((await review({ rating: 5 })).status).toBe(409);
  });

  it("updates the average and the count when someone else reviews it", async () => {
    await review({ rating: 5 }, ctx.tokens.patron2);
    const res = await ctx.http.get("/books/10/reviews");
    expect(res.body.count).toBe(2);
    expect(res.body.average).toBe(4.5);
  });

  describe("validation", () => {
    it.each([
      ["0 stars", { rating: 0 }],
      ["6 stars", { rating: 6 }],
      ["a half star", { rating: 3.5 }],
      ["a rating written as text", { rating: "5" }],
      ["no rating", {}],
      ["a comment that is too long", { rating: 5, comment: "x".repeat(501) }],
    ])("%s answers 400", async (_label, body) => {
      expect((await review(body, ctx.tokens.librarian, 11)).status).toBe(400);
    });

    it("answers 404 for a book that does not exist", async () => {
      expect((await review({ rating: 5 }, ctx.tokens.patron, 999)).status).toBe(404);
      expect((await ctx.http.get("/books/999/reviews")).status).toBe(404);
    });
  });

  describe("deleting", () => {
    it("a patron cannot delete someone else's review (403)", async () => {
      const mine = ctx.db.reviews.find((r) => r.userId === 2)!;
      const res = await ctx.http.delete(`/reviews/${mine.id}`).set(ctx.bearer(ctx.tokens.patron2));
      expect(res.status).toBe(403);
    });

    it("a patron can delete their own review", async () => {
      const mine = ctx.db.reviews.find((r) => r.userId === 2)!;
      const res = await ctx.http.delete(`/reviews/${mine.id}`).set(ctx.bearer(ctx.tokens.patron));
      expect(res.status).toBe(200);
      expect((await ctx.http.get("/books/10/reviews")).body.count).toBe(1);
    });

    it("a librarian can delete any review", async () => {
      const others = ctx.db.reviews.find((r) => r.userId === 3)!;
      const res = await ctx.http.delete(`/reviews/${others.id}`).set(ctx.bearer(ctx.tokens.librarian));
      expect(res.status).toBe(200);
      expect((await ctx.http.get("/books/10/reviews")).body.count).toBe(0);
    });

    it("answers 404 for a review that does not exist", async () => {
      expect((await ctx.http.delete("/reviews/999").set(ctx.bearer(ctx.tokens.librarian))).status).toBe(404);
    });
  });
});
