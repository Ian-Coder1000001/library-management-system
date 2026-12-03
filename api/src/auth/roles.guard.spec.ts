import { describe, it, expect, vi } from "vitest";
import { RolesGuard } from "./roles.guard.js";

// builds the bits of the request context that the guard reads
function makeContext(user: unknown) {
  return {
    getHandler: () => ({}),
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as never;
}

function makeGuard(requiredRoles: string[] | undefined) {
  const reflector = { get: vi.fn().mockReturnValue(requiredRoles) };
  return new RolesGuard(reflector as never);
}

describe("RolesGuard", () => {
  it("lets anyone through when the route has no @Roles()", () => {
    expect(makeGuard(undefined).canActivate(makeContext({ role: "PATRON" }))).toBe(true);
  });

  it("lets a librarian into a librarian-only route", () => {
    expect(makeGuard(["LIBRARIAN"]).canActivate(makeContext({ role: "LIBRARIAN" }))).toBe(true);
  });

  it("blocks a patron from a librarian-only route", () => {
    expect(makeGuard(["LIBRARIAN"]).canActivate(makeContext({ role: "PATRON" }))).toBe(false);
  });

  it("blocks a request that has no user at all", () => {
    expect(makeGuard(["LIBRARIAN"]).canActivate(makeContext(undefined))).toBe(false);
  });
});
