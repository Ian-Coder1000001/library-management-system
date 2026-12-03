import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service.js";
import { CreateReviewDto } from "./dto/create-review.dto.js";
import { averageRating } from "./rating.js";

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async findForBook(bookId: number) {
    await this.checkBookExists(bookId);

    const reviews = await this.prisma.review.findMany({
      where: { bookId },
      include: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });

    return {
      average: averageRating(reviews.map((review: { rating: number }) => review.rating)),
      count: reviews.length,
      reviews,
    };
  }

  async create(userId: number, bookId: number, dto: CreateReviewDto) {
    await this.checkBookExists(bookId);

    // one review per person per book (the database has a unique rule too)
    const existing = await this.prisma.review.findFirst({ where: { bookId, userId } });
    if (existing) {
      throw new ConflictException("You have already reviewed this book");
    }

    return this.prisma.review.create({
      data: { bookId, userId, rating: dto.rating, comment: dto.comment },
      include: { user: { select: { id: true, name: true } } },
    });
  }

  // a person can delete their own review, and a librarian can delete any review
  async remove(id: number, user: { userId: number; role: string }) {
    const review = await this.prisma.review.findUnique({ where: { id } });
    if (!review) throw new NotFoundException(`Review ${id} not found`);

    if (review.userId !== user.userId && user.role !== "LIBRARIAN") {
      throw new ForbiddenException("You can only delete your own reviews");
    }

    return this.prisma.review.delete({ where: { id } });
  }

  private async checkBookExists(bookId: number) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) throw new NotFoundException(`Book ${bookId} not found`);
  }
}
