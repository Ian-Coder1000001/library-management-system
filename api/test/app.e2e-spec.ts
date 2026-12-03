import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { createTestApp } from "./helpers/test-app.js";

describe("App (e2e)", () => {
  let ctx: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx.app.close();
  });

  it("GET / answers (used as a health check by the host)", async () => {
    const res = await ctx.http.get("/");
    expect(res.status).toBe(200);
    expect(res.text).toBe("Hello World!");
  });
});
