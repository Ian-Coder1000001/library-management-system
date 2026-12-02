import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { BookingStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateBookingDto } from "./dto/create-booking.dto.js";

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { name: "asc" } });
  }

  async create(userId: number, dto: CreateBookingDto) {
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException("The end time must be after the start time");
    }

    // one day of grace, so a different time zone cannot block "today"
    const earliest = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (dto.date < earliest) {
      throw new BadRequestException("The date cannot be in the past");
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    // two bookings overlap when the old one starts before the new one ends
    // AND the old one ends after the new one starts
    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date: dto.date,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });

    if (conflict) {
      throw new ConflictException("This space is already booked for that time");
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
      },
      include: { space: true },
    });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: [{ date: "desc" }, { startTime: "asc" }],
    });
  }

  findAll() {
    return this.prisma.booking.findMany({
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ date: "desc" }, { startTime: "asc" }],
    });
  }

  // userId is given when a patron cancels (they may only cancel their own),
  // and left out when a librarian cancels
  async cancel(id: number, userId?: number) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking || (userId !== undefined && booking.userId !== userId)) {
      throw new NotFoundException(`Booking ${id} not found`);
    }
    if (booking.status === BookingStatus.CANCELLED) {
      throw new ConflictException("This booking is already cancelled");
    }
    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: { space: true },
    });
  }
}