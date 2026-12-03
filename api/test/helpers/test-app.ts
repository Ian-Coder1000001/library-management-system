import { Test } from "@nestjs/testing";
import { ValidationPipe } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import request from "supertest";
import * as bcrypt from "bcrypt";
import { createFakePrisma } from "./fake-prisma.js";
import type { FakeDb } from "./fake-prisma.js";

export const PASSWORD = "Passw0rd!";

// Starts the real app (all modules, guards and the ValidationPipe) with the
// fake database, and gives back a ready-made login token for each role.
export async function createTestApp() {
  // must be set before the app code is loaded, because the JWT module reads it then
  process.env.JWT_SECRET = "e2e-test-secret";
  const { AppModule } = await import("../../src/app.module.js");
  const { PrismaService } = await import("../../src/prisma/prisma.service.js");

  const passwordHash = await bcrypt.hash(PASSWORD, 4);
  const db: FakeDb = {
    users: [
      { id: 1, email: "lib@test.com", name: "Lena Librarian", role: "LIBRARIAN", passwordHash },
      { id: 2, email: "pat@test.com", name: "Pat Patron", role: "PATRON", passwordHash },
      { id: 3, email: "sam@test.com", name: "Sam Patron", role: "PATRON", passwordHash },
    ],
    genres: [{ id: 1, name: "Fiction", slug: "fiction" }],
    books: [
      { id: 10, title: "Dune", author: "Herbert", isbn: "111", totalCopies: 1, availableCopies: 1, genreId: 1 },
      { id: 11, title: "The Hobbit", author: "Tolkien", isbn: "222", totalCopies: 2, availableCopies: 2, genreId: 1 },
    ],
    spaces: [
      { id: 1, name: "Room A", capacity: 4 },
      { id: 2, name: "Room B", capacity: 8 },
    ],
    reviews: [],
    borrowRequests: [],
    bookings: [],
  };

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(createFakePrisma(db))
    .compile();

  const app: INestApplication = moduleRef.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.init();

  const jwt = app.get(JwtService);
  const tokens = {
    librarian: jwt.sign({ sub: 1, role: "LIBRARIAN" }),
    patron: jwt.sign({ sub: 2, role: "PATRON" }),
    patron2: jwt.sign({ sub: 3, role: "PATRON" }),
  };
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  return { app, http: request(app.getHttpServer()), db, tokens, bearer };
}
