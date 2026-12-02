import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  Req,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { BookingsService } from "./bookings.service.js";
import { CreateBookingDto } from "./dto/create-booking.dto.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";

@Controller()
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  // anyone can see which spaces exist
  @Get("spaces")
  findSpaces() {
    return this.bookingsService.findSpaces();
  }

  // ----- patron routes -----

  @Post("bookings")
  @UseGuards(JwtAuthGuard)
  create(@Req() req: { user: { userId: number } }, @Body() dto: CreateBookingDto) {
    return this.bookingsService.create(req.user.userId, dto);
  }

  @Get("bookings/mine")
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: { user: { userId: number } }) {
    return this.bookingsService.findMine(req.user.userId);
  }

  @Patch("bookings/:id/cancel")
  @UseGuards(JwtAuthGuard)
  cancelMine(@Req() req: { user: { userId: number } }, @Param("id", ParseIntPipe) id: number) {
    return this.bookingsService.cancel(id, req.user.userId);
  }

  // ----- librarian routes -----

  @Get("admin/bookings")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  findAll() {
    return this.bookingsService.findAll();
  }

  @Patch("admin/bookings/:id/cancel")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  cancel(@Param("id", ParseIntPipe) id: number) {
    return this.bookingsService.cancel(id);
  }
}