import { describe, it, expect, vi, beforeEach } from "vitest";
import { BadRequestException, NotFoundException, ConflictException } from "@nestjs/common";
import { BooksService } from "./books.service.js";

function makePrisma() {
  const prisma: any = {
    book: { findMany: vi.fn().mockResolvedValue([]), count: vi.fn().mockResolvedValue(0), findUnique: vi.fn() },
    borrowRequest: { count: vi.fn().mockResolvedValue(0) },
  };
  prisma.$transaction = vi.fn((list: Promise<unknown>[]) => Promise.all(list));
  return prisma;
}

describe("BooksService", () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: BooksService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new BooksService(prisma);
  });

  describe("findAll", () => {
    it("builds the where clause from the genre and the search words (title or author, ignoring case)", async () => {
      await service.findAll("2", "dune");
      const args = prisma.book.findMany.mock.calls[0][0];
      expect(args.where).toEqual({
        genreId: 2,
        OR: [
          { title: { contains: "dune", mode: "insensitive" } },
          { author: { contains: "dune", mode: "insensitive" } },
        ],
      });
    });

    it("uses an empty where clause when there are no filters", async () => {
      await service.findAll();
      expect(prisma.book.findMany.mock.calls[0][0].where).toEqual({});
    });

    it("skips and takes the right rows for page 3 with 5 per page", async () => {
      await service.findAll(undefined, undefined, "3", "5");
      const args = prisma.book.findMany.mock.calls[0][0];
      expect(args.skip).toBe(10);
      expect(args.take).toBe(5);
    });

    it("never takes more than 50 rows and never goes below page 1", async () => {
      await service.findAll(undefined, undefined, "-4", "500");
      const args = prisma.book.findMany.mock.calls[0][0];
      expect(args.take).toBe(50);
      expect(args.skip).toBe(0);
    });

    it("sorts by title unless asked for author", async () => {
      await service.findAll();
      expect(prisma.book.findMany.mock.calls[0][0].orderBy).toEqual({ title: "asc" });
      await service.findAll(undefined, undefined, undefined, undefined, "author");
      expect(prisma.book.findMany.mock.calls[1][0].orderBy).toEqual({ author: "asc" });
    });

    it("rejects a genreId that is not a number", async () => {
      await expect(service.findAll("abc")).rejects.toBeInstanceOf(BadRequestException);
    });

    it("returns the page details and the average rating instead of the raw reviews", async () => {
      prisma.book.findMany.mockResolvedValue([
        { id: 1, title: "Dune", reviews: [{ rating: 4 }, { rating: 5 }] },
        { id: 2, title: "Emma", reviews: [] },
      ]);
      prisma.book.count.mockResolvedValue(25);
      const result = await service.findAll(undefined, undefined, "1", "10");
      expect(result.totalPages).toBe(3);
      expect(result.total).toBe(25);
      expect(result.data[0]).toMatchObject({ id: 1, averageRating: 4.5, reviewCount: 2 });
      expect(result.data[0]).not.toHaveProperty("reviews");
      expect(result.data[1]).toMatchObject({ averageRating: 0, reviewCount: 0 });
    });
  });

  describe("findOne", () => {
    it("throws NotFound for a missing book", async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.findOne(1)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe("remove", () => {
    it("will not delete a book that has borrow history", async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 1, reviews: [] });
      prisma.borrowRequest.count.mockResolvedValue(2);
      await expect(service.remove(1)).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
