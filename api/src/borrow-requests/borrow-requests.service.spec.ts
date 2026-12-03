import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ConflictException, BadRequestException, NotFoundException } from "@nestjs/common";
import { BorrowRequestsService } from "./borrow-requests.service.js";

// a fake PrismaService. $transaction just runs the function with the same fake.
function makePrisma() {
  const prisma: any = {
    book: { findUnique: vi.fn(), updateMany: vi.fn(), update: vi.fn() },
    borrowRequest: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  };
  prisma.$transaction = vi.fn((fn: (tx: unknown) => unknown) => fn(prisma));
  return prisma;
}

describe("BorrowRequestsService", () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: BorrowRequestsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new BorrowRequestsService(prisma);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("create", () => {
    it("copies the book title and author onto the request", async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 10, title: "Dune", author: "Herbert" });
      prisma.borrowRequest.findFirst.mockResolvedValue(null);
      await service.create(2, { bookId: 10 });
      expect(prisma.borrowRequest.create).toHaveBeenCalledWith({
        data: { userId: 2, bookId: 10, bookTitle: "Dune", bookAuthor: "Herbert" },
      });
    });

    it("rejects a book that does not exist", async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.create(2, { bookId: 99 })).rejects.toBeInstanceOf(NotFoundException);
    });

    it("rejects a second open request for the same book", async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 10, title: "Dune", author: "Herbert" });
      prisma.borrowRequest.findFirst.mockResolvedValue({ id: 1 });
      await expect(service.create(2, { bookId: 10 })).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.borrowRequest.create).not.toHaveBeenCalled();
    });
  });

  describe("updateStatus", () => {
    it("rejects a jump the lifecycle does not allow (REQUESTED to BORROWED)", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 10, status: "REQUESTED" });
      await expect(service.updateStatus(1, "BORROWED" as never)).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    });

    it("rejects an unknown request", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(null);
      await expect(service.updateStatus(1, "APPROVED" as never)).rejects.toBeInstanceOf(NotFoundException);
    });

    it("approving reserves a copy with a single guarded update", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 10, status: "REQUESTED" });
      prisma.book.updateMany.mockResolvedValue({ count: 1 });
      await service.updateStatus(1, "APPROVED" as never);
      expect(prisma.book.updateMany).toHaveBeenCalledWith({
        where: { id: 10, availableCopies: { gt: 0 } },
        data: { availableCopies: { decrement: 1 } },
      });
    });

    it("refuses to approve when no copies are left", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 10, status: "REQUESTED" });
      prisma.book.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.updateStatus(1, "APPROVED" as never)).rejects.toBeInstanceOf(ConflictException);
      expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
    });

    it("sets a due date 14 days ahead when the book is borrowed", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 10, status: "APPROVED" });
      await service.updateStatus(1, "BORROWED" as never);
      const data = prisma.borrowRequest.update.mock.calls[0][0].data;
      expect(data.dueDate).toEqual(new Date("2026-01-15T00:00:00Z"));
    });

    it("charges a fine for a late return, and puts the copy back", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-20T12:00:00Z"));
      // due 3.5 days ago, so 4 started days late, 4 x 10 = 40
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1, bookId: 10, status: "BORROWED", dueDate: new Date("2026-01-17T00:00:00Z"),
      });
      await service.updateStatus(1, "RETURNED" as never);
      const data = prisma.borrowRequest.update.mock.calls[0][0].data;
      expect(data.fineAmount).toBe(40);
      expect(data.returnDate).toEqual(new Date("2026-01-20T12:00:00Z"));
      expect(prisma.book.update).toHaveBeenCalledWith({
        where: { id: 10 },
        data: { availableCopies: { increment: 1 } },
      });
    });

    it("charges no fine for an on-time return", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-01-10T00:00:00Z"));
      prisma.borrowRequest.findUnique.mockResolvedValue({
        id: 1, bookId: 10, status: "BORROWED", dueDate: new Date("2026-01-15T00:00:00Z"),
      });
      await service.updateStatus(1, "RETURNED" as never);
      expect(prisma.borrowRequest.update.mock.calls[0][0].data.fineAmount).toBe(0);
    });

    it("gives the copy back when an approved request is cancelled", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 10, status: "APPROVED" });
      await service.updateStatus(1, "CANCELLED" as never);
      expect(prisma.book.update).toHaveBeenCalledWith({
        where: { id: 10 },
        data: { availableCopies: { increment: 1 } },
      });
    });

    it("does not touch the copies when a waiting request is rejected", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, bookId: 10, status: "REQUESTED" });
      await service.updateStatus(1, "CANCELLED" as never);
      expect(prisma.book.update).not.toHaveBeenCalled();
      expect(prisma.book.updateMany).not.toHaveBeenCalled();
    });
  });

  describe("cancelMine", () => {
    it("hides other people's requests", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, userId: 5, status: "REQUESTED" });
      await expect(service.cancelMine(2, 1)).rejects.toBeInstanceOf(NotFoundException);
    });

    it("only cancels requests that are still waiting", async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue({ id: 1, userId: 2, status: "APPROVED" });
      await expect(service.cancelMine(2, 1)).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe("findAll", () => {
    it("rejects a status that does not exist", () => {
      expect(() => service.findAll("BOGUS")).toThrow(BadRequestException);
    });
  });
});
