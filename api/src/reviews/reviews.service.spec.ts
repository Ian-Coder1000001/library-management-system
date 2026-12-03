import { describe, it, expect, vi, beforeEach } from "vitest";
import { ConflictException, NotFoundException, ForbiddenException } from "@nestjs/common";
import { ReviewsService } from "./reviews.service.js";

function makePrisma() {
  return {
    book: { findUnique: vi.fn().mockResolvedValue({ id: 1 }) },
    review: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), delete: vi.fn() },
  } as any;
}

describe("ReviewsService", () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: ReviewsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new ReviewsService(prisma);
  });

  it("works out the average and the count for a book", async () => {
    prisma.review.findMany.mockResolvedValue([{ rating: 4 }, { rating: 5 }]);
    const result = await service.findForBook(1);
    expect(result.average).toBe(4.5);
    expect(result.count).toBe(2);
  });

  it("gives an average of 0 for a book with no reviews", async () => {
    prisma.review.findMany.mockResolvedValue([]);
    expect(await service.findForBook(1)).toMatchObject({ average: 0, count: 0 });
  });

  it("rejects reviews for a book that does not exist", async () => {
    prisma.book.findUnique.mockResolvedValue(null);
    await expect(service.findForBook(9)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.create(2, 9, { rating: 5 })).rejects.toBeInstanceOf(NotFoundException);
  });

  it("only lets a person review a book once", async () => {
    prisma.review.findFirst.mockResolvedValue({ id: 3 });
    await expect(service.create(2, 1, { rating: 5 })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.review.create).not.toHaveBeenCalled();
  });

  it("saves the review for the logged-in user", async () => {
    prisma.review.findFirst.mockResolvedValue(null);
    await service.create(2, 1, { rating: 4, comment: "Great" });
    expect(prisma.review.create.mock.calls[0][0].data).toEqual({ bookId: 1, userId: 2, rating: 4, comment: "Great" });
  });

  describe("remove", () => {
    it("rejects a review that does not exist", async () => {
      prisma.review.findUnique.mockResolvedValue(null);
      await expect(service.remove(1, { userId: 2, role: "PATRON" })).rejects.toBeInstanceOf(NotFoundException);
    });

    it("stops a patron deleting someone else's review", async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 5 });
      await expect(service.remove(1, { userId: 2, role: "PATRON" })).rejects.toBeInstanceOf(ForbiddenException);
      expect(prisma.review.delete).not.toHaveBeenCalled();
    });

    it("lets a person delete their own review", async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 2 });
      await service.remove(1, { userId: 2, role: "PATRON" });
      expect(prisma.review.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it("lets a librarian delete any review", async () => {
      prisma.review.findUnique.mockResolvedValue({ id: 1, userId: 5 });
      await service.remove(1, { userId: 2, role: "LIBRARIAN" });
      expect(prisma.review.delete).toHaveBeenCalled();
    });
  });
});
