import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { BorrowStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateBorrowRequestDto } from "./dto/create-borrow-request.dto.js";
import { calculateFine } from "./fine-calculator.js";

const LOAN_DAYS = 14;
const FINE_PER_DAY = 10;

// requests that are still open (a patron cannot open a second one for the same book)
const OPEN_STATUSES = [
  BorrowStatus.REQUESTED,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];

// which status can follow which
const NEXT_STATUSES: Record<BorrowStatus, BorrowStatus[]> = {
  REQUESTED: [BorrowStatus.APPROVED, BorrowStatus.CANCELLED],
  APPROVED: [BorrowStatus.BORROWED, BorrowStatus.CANCELLED],
  BORROWED: [BorrowStatus.RETURNED, BorrowStatus.OVERDUE],
  OVERDUE: [BorrowStatus.RETURNED],
  RETURNED: [],
  CANCELLED: [],
};

@Injectable()
export class BorrowRequestsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) throw new NotFoundException(`Book ${dto.bookId} not found`);

    const open = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: book.id, status: { in: OPEN_STATUSES } },
    });
    if (open) {
      throw new ConflictException("You already have an open request for this book");
    }

    // the title and author are copied onto the request, so the history
    // stays the same even if the book is edited later
    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
      },
    });
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestDate: "desc" },
    });
  }

  findAll(status?: string) {
    if (status && !Object.values(BorrowStatus).includes(status as BorrowStatus)) {
      throw new BadRequestException(`status must be one of: ${Object.values(BorrowStatus).join(", ")}`);
    }
    return this.prisma.borrowRequest.findMany({
      where: status ? { status: status as BorrowStatus } : {},
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { requestDate: "desc" },
    });
  }

  // a patron cancelling their own request (only while it is still waiting)
  async cancelMine(userId: number, id: number) {
    const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
    if (!request || request.userId !== userId) {
      throw new NotFoundException(`Request ${id} not found`);
    }
    if (request.status !== BorrowStatus.REQUESTED) {
      throw new ConflictException("Only requests that are still waiting can be cancelled");
    }
    return this.prisma.borrowRequest.update({
      where: { id },
      data: { status: BorrowStatus.CANCELLED },
    });
  }

  // a librarian moving a request to its next status
  updateStatus(id: number, newStatus: BorrowStatus) {
    // everything happens in one transaction, so the request and the
    // number of copies can never get out of step
    return this.prisma.$transaction(async (tx) => {
      const request = await tx.borrowRequest.findUnique({ where: { id } });
      if (!request) throw new NotFoundException(`Request ${id} not found`);

      if (!NEXT_STATUSES[request.status as BorrowStatus].includes(newStatus)) {
        throw new BadRequestException(
          `A request that is ${request.status} cannot be changed to ${newStatus}`,
        );
      }

      const data: { status: BorrowStatus; dueDate?: Date; returnDate?: Date; fineAmount?: number } = {
        status: newStatus,
      };

      if (newStatus === BorrowStatus.APPROVED) {
        // reserve one copy. The check and the change are one step, so two
        // librarians cannot both take the last copy.
        const reserved = await tx.book.updateMany({
          where: { id: request.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (reserved.count === 0) {
          throw new ConflictException("No copies of this book are available right now");
        }
      }

      if (newStatus === BorrowStatus.BORROWED) {
        data.dueDate = new Date(Date.now() + LOAN_DAYS * 24 * 60 * 60 * 1000);
      }

      if (newStatus === BorrowStatus.RETURNED) {
        const now = new Date();
        data.returnDate = now;
        // the fine is worked out here from the saved due date, never from the client
        data.fineAmount = request.dueDate ? calculateFine(request.dueDate, now, FINE_PER_DAY) : 0;
        await tx.book.update({
          where: { id: request.bookId },
          data: { availableCopies: { increment: 1 } },
        });
      }

      if (newStatus === BorrowStatus.CANCELLED && request.status === BorrowStatus.APPROVED) {
        // the reserved copy goes back on the shelf
        await tx.book.update({
          where: { id: request.bookId },
          data: { availableCopies: { increment: 1 } },
        });
      }

      return tx.borrowRequest.update({ where: { id }, data });
    });
  }
}