import { describe, it, expect, vi, beforeEach } from "vitest";
import { ConflictException, BadRequestException, NotFoundException } from "@nestjs/common";
import { BookingsService } from "./bookings.service.js";

function makePrisma() {
  return {
    space: { findUnique: vi.fn(), findMany: vi.fn() },
    booking: { findFirst: vi.fn(), create: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  } as any;
}

const slot = { spaceId: 1, date: "2099-01-10", startTime: "10:00", endTime: "11:00" };

describe("BookingsService", () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: BookingsService;

  beforeEach(() => {
    prisma = makePrisma();
    service = new BookingsService(prisma);
    prisma.space.findUnique.mockResolvedValue({ id: 1, name: "Room A" });
    prisma.booking.findFirst.mockResolvedValue(null);
  });

  describe("create", () => {
    it("looks for a confirmed booking that overlaps (starts before the new end AND ends after the new start)", async () => {
      await service.create(2, slot);
      expect(prisma.booking.findFirst).toHaveBeenCalledWith({
        where: {
          spaceId: 1,
          date: "2099-01-10",
          status: "CONFIRMED",
          startTime: { lt: "11:00" },
          endTime: { gt: "10:00" },
        },
      });
    });

    it("throws a 409 ConflictException when there is an overlap", async () => {
      prisma.booking.findFirst.mockResolvedValue({ id: 9 });
      await expect(service.create(2, slot)).rejects.toBeInstanceOf(ConflictException);
      await expect(service.create(2, slot)).rejects.toThrow("This space is already booked for that time");
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it("saves the booking for the logged-in user when there is no overlap", async () => {
      await service.create(2, slot);
      expect(prisma.booking.create).toHaveBeenCalledWith({
        data: { userId: 2, spaceId: 1, date: "2099-01-10", startTime: "10:00", endTime: "11:00" },
        include: { space: true },
      });
    });

    it("rejects an end time that is not after the start time, before touching the database", async () => {
      await expect(service.create(2, { ...slot, startTime: "11:00", endTime: "10:00" })).rejects.toBeInstanceOf(BadRequestException);
      await expect(service.create(2, { ...slot, startTime: "10:00", endTime: "10:00" })).rejects.toBeInstanceOf(BadRequestException);
      expect(prisma.booking.findFirst).not.toHaveBeenCalled();
    });

    it("rejects a date in the past", async () => {
      await expect(service.create(2, { ...slot, date: "2000-01-01" })).rejects.toBeInstanceOf(BadRequestException);
    });

    it("rejects a space that does not exist", async () => {
      prisma.space.findUnique.mockResolvedValue(null);
      await expect(service.create(2, slot)).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe("cancel", () => {
    it("does not let a patron cancel someone else's booking", async () => {
      prisma.booking.findUnique.mockResolvedValue({ id: 5, userId: 7, status: "CONFIRMED" });
      await expect(service.cancel(5, 2)).rejects.toBeInstanceOf(NotFoundException);
    });

    it("lets a librarian cancel any booking (no user id given)", async () => {
      prisma.booking.findUnique.mockResolvedValue({ id: 5, userId: 7, status: "CONFIRMED" });
      await service.cancel(5);
      expect(prisma.booking.update).toHaveBeenCalled();
    });

    it("refuses to cancel twice", async () => {
      prisma.booking.findUnique.mockResolvedValue({ id: 5, userId: 2, status: "CANCELLED" });
      await expect(service.cancel(5, 2)).rejects.toBeInstanceOf(ConflictException);
    });
  });
});
