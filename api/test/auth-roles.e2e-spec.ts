import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestApp, PASSWORD } from "./helpers/test-app.js";

describe("Authentication and role checks (e2e)", () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  // every route that needs a login, and every route that needs a librarian
  const needLogin: [string, string][] = [
    ["get", "/users/profile"],
    ["post", "/borrow-requests"],
    ["get", "/borrow-requests/mine"],
    ["post", "/bookings"],
    ["get", "/bookings/mine"],
    ["post", "/books/10/reviews"],
    ["delete", "/reviews/1"],
  ];
  const needLibrarian: [string, string][] = [
    ["post", "/books"],
    ["patch", "/books/10"],
    ["delete", "/books/10"],
    ["post", "/genres"],
    ["patch", "/genres/1"],
    ["delete", "/genres/1"],
    ["get", "/admin/borrow-requests"],
    ["patch", "/admin/borrow-requests/1"],
    ["get", "/admin/bookings"],
    ["patch", "/admin/bookings/1/cancel"],
  ];

  describe("no token", () => {
    it.each([...needLogin, ...needLibrarian])("%s %s answers 401", async (method, path) => {
      const res = await (ctx.http as any)[method](path).send({});
      expect(res.status).toBe(401);
    });

    it("rejects a token that was made up", async () => {
      const res = await ctx.http.get("/users/profile").set(ctx.bearer("not.a.real-token"));
      expect(res.status).toBe(401);
    });
  });

  describe("a patron on librarian-only routes", () => {
    it.each(needLibrarian)("%s %s answers 403", async (method, path) => {
      const res = await (ctx.http as any)[method](path).set(ctx.bearer(ctx.tokens.patron)).send({});
      expect(res.status).toBe(403);
    });
  });

  describe("a librarian", () => {
    it("can open the admin lists", async () => {
      const requests = await ctx.http.get("/admin/borrow-requests").set(ctx.bearer(ctx.tokens.librarian));
      const bookings = await ctx.http.get("/admin/bookings").set(ctx.bearer(ctx.tokens.librarian));
      expect(requests.status).toBe(200);
      expect(bookings.status).toBe(200);
    });

    it("still gets the validation rules (a book with 0 copies is a 400)", async () => {
      const res = await ctx.http
        .post("/books")
        .set(ctx.bearer(ctx.tokens.librarian))
        .send({ title: "T", author: "A", isbn: "9", totalCopies: 0, genreId: 1 });
      expect(res.status).toBe(400);
    });
  });

  describe("profile", () => {
    it("returns the logged-in user and never the password hash", async () => {
      const res = await ctx.http.get("/users/profile").set(ctx.bearer(ctx.tokens.patron));
      expect(res.status).toBe(200);
      expect(res.body.email).toBe("pat@test.com");
      expect(res.body).not.toHaveProperty("passwordHash");
    });
  });

  describe("register", () => {
    it("always makes a PATRON, even if the body asks for LIBRARIAN", async () => {
      const res = await ctx.http
        .post("/auth/register")
        .send({ email: "new@test.com", name: "New", password: "LongEnough1!", role: "LIBRARIAN" });
      expect(res.status).toBe(201);
      expect(res.body.role).toBe("PATRON");
      expect(res.body).not.toHaveProperty("passwordHash");
      const saved = ctx.db.users.find((user) => user.email === "new@test.com")!;
      expect(saved.role).toBe("PATRON");
      expect(saved.passwordHash).not.toBe("LongEnough1!"); // saved as a hash
      expect(saved.passwordHash.startsWith("$2")).toBe(true);
    });

    it("rejects a duplicate email with 409", async () => {
      const res = await ctx.http
        .post("/auth/register")
        .send({ email: "pat@test.com", name: "Dup", password: "LongEnough1!" });
      expect(res.status).toBe(409);
    });

    it("rejects a bad email and a short password with 400", async () => {
      const res = await ctx.http.post("/auth/register").send({ email: "nope", name: "X", password: "123" });
      expect(res.status).toBe(400);
    });
  });

  describe("login", () => {
    it("gives a token and the user for the right password", async () => {
      const res = await ctx.http.post("/auth/login").send({ email: "lib@test.com", password: PASSWORD });
      expect(res.status).toBe(200);
      expect(typeof res.body.accessToken).toBe("string");
      expect(res.body.user.role).toBe("LIBRARIAN");
    });

    it("gives the same 401 message for a wrong password and an unknown email", async () => {
      const wrongPassword = await ctx.http.post("/auth/login").send({ email: "lib@test.com", password: "wrong-pass" });
      const unknownEmail = await ctx.http.post("/auth/login").send({ email: "who@test.com", password: PASSWORD });
      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    });
  });
});

describe("Login rate limit (e2e)", () => {
  it("allows 5 attempts a minute, then answers 429", async () => {
    const ctx = await createTestApp(); // its own app, so the counter starts at zero
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await ctx.http.post("/auth/login").send({ email: "lib@test.com", password: "wrong-pass" });
      statuses.push(res.status);
    }
    expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
    await ctx.app.close();
  });
});
