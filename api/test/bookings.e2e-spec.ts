import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestApp } from "./helpers/test-app.js";

describe("Space bookings (e2e)", () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  const book = (body: object, token = ctx?.tokens.patron) =>
    ctx.http.post("/bookings").set(ctx.bearer(token)).send({ spaceId: 1, date: "2099-01-10", ...body });

  it("lists the spaces without a login", async () => {
    const res = await ctx.http.get("/spaces");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
  });

  it("accepts the first booking", async () => {
    const res = await book({ startTime: "10:00", endTime: "11:00" });
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("CONFIRMED");
  });

  describe("rejects every kind of overlap with 409", () => {
    it.each([
      ["the exact same time", "10:00", "11:00"],
      ["starting inside the existing booking", "10:30", "11:30"],
      ["ending inside the existing booking", "09:30", "10:30"],
      ["sitting inside the existing booking", "10:15", "10:45"],
      ["surrounding the existing booking", "09:00", "12:00"],
    ])("%s", async (_label, startTime, endTime) => {
      const res = await book({ startTime, endTime }, ctx.tokens.patron2);
      expect(res.status).toBe(409);
      expect(res.body.message).toBe("This space is already booked for that time");
    });
  });

  describe("allows bookings that do not overlap", () => {
    it("starting exactly when the other one ends", async () => {
      expect((await book({ startTime: "11:00", endTime: "12:00" }, ctx.tokens.patron2)).status).toBe(201);
    });
    it("ending exactly when the other one starts", async () => {
      expect((await book({ startTime: "09:00", endTime: "10:00" }, ctx.tokens.patron2)).status).toBe(201);
    });
    it("at the same time on another day", async () => {
      expect((await book({ date: "2099-01-11", startTime: "10:00", endTime: "11:00" })).status).toBe(201);
    });
    it("at the same time in another room", async () => {
      expect((await book({ spaceId: 2, startTime: "10:00", endTime: "11:00" })).status).toBe(201);
    });
  });

  describe("validation", () => {
    it.each([
      ["end before start", { startTime: "15:00", endTime: "14:00" }],
      ["a time written wrongly", { startTime: "9:5", endTime: "10:00" }],
      ["a date in the past", { date: "2000-01-01", startTime: "10:00", endTime: "11:00" }],
      ["a spaceId written as text", { spaceId: "1", startTime: "13:00", endTime: "14:00" }],
    ])("%s answers 400", async (_label, body) => {
      expect((await book(body)).status).toBe(400);
    });

    it("answers 404 for a space that does not exist", async () => {
      expect((await book({ spaceId: 99, startTime: "13:00", endTime: "14:00" })).status).toBe(404);
    });
  });

  describe("cancelling", () => {
    it("a patron cannot cancel someone else's booking", async () => {
      const mine = await book({ date: "2099-02-01", startTime: "10:00", endTime: "11:00" });
      const res = await ctx.http.patch(`/bookings/${mine.body.id}/cancel`).set(ctx.bearer(ctx.tokens.patron2));
      expect(res.status).toBe(404);
    });

    it("a cancelled booking frees the slot for someone else", async () => {
      const first = await book({ date: "2099-03-01", startTime: "10:00", endTime: "11:00" });
      expect((await book({ date: "2099-03-01", startTime: "10:30", endTime: "11:30" }, ctx.tokens.patron2)).status).toBe(409);
      const cancel = await ctx.http.patch(`/admin/bookings/${first.body.id}/cancel`).set(ctx.bearer(ctx.tokens.librarian));
      expect(cancel.status).toBe(200);
      expect((await book({ date: "2099-03-01", startTime: "10:30", endTime: "11:30" }, ctx.tokens.patron2)).status).toBe(201);
    });

    it("cancelling twice answers 409", async () => {
      const made = await book({ date: "2099-04-01", startTime: "10:00", endTime: "11:00" });
      await ctx.http.patch(`/bookings/${made.body.id}/cancel`).set(ctx.bearer(ctx.tokens.patron));
      const again = await ctx.http.patch(`/bookings/${made.body.id}/cancel`).set(ctx.bearer(ctx.tokens.patron));
      expect(again.status).toBe(409);
    });
  });
});
