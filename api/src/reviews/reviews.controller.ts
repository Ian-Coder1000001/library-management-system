import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  Req,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { ReviewsService } from "./reviews.service.js";
import { CreateReviewDto } from "./dto/create-review.dto.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";

@Controller()
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  // anyone can read the reviews
  @Get("books/:id/reviews")
  findForBook(@Param("id", ParseIntPipe) id: number) {
    return this.reviewsService.findForBook(id);
  }

  @Post("books/:id/reviews")
  @UseGuards(JwtAuthGuard)
  create(
    @Req() req: { user: { userId: number } },
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CreateReviewDto,
  ) {
    return this.reviewsService.create(req.user.userId, id, dto);
  }

  @Delete("reviews/:id")
  @UseGuards(JwtAuthGuard)
  remove(
    @Req() req: { user: { userId: number; role: string } },
    @Param("id", ParseIntPipe) id: number,
  ) {
    return this.reviewsService.remove(id, req.user);
  }
}
