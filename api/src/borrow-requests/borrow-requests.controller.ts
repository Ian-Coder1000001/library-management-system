import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Query,
  Body,
  Req,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { BorrowRequestsService } from "./borrow-requests.service.js";
import { CreateBorrowRequestDto } from "./dto/create-borrow-request.dto.js";
import { UpdateBorrowStatusDto } from "./dto/update-borrow-status.dto.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { RolesGuard } from "../auth/roles.guard.js";
import { Roles } from "../auth/roles.decorator.js";

@Controller()
export class BorrowRequestsController {
  constructor(private borrowRequestsService: BorrowRequestsService) {}

  // ----- patron routes -----

  @Post("borrow-requests")
  @UseGuards(JwtAuthGuard)
  create(@Req() req: { user: { userId: number } }, @Body() dto: CreateBorrowRequestDto) {
    return this.borrowRequestsService.create(req.user.userId, dto);
  }

  @Get("borrow-requests/mine")
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: { user: { userId: number } }) {
    return this.borrowRequestsService.findMine(req.user.userId);
  }

  @Patch("borrow-requests/:id/cancel")
  @UseGuards(JwtAuthGuard)
  cancelMine(@Req() req: { user: { userId: number } }, @Param("id", ParseIntPipe) id: number) {
    return this.borrowRequestsService.cancelMine(req.user.userId, id);
  }

  // ----- librarian routes -----

  @Get("admin/borrow-requests")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  findAll(@Query("status") status?: string) {
    return this.borrowRequestsService.findAll(status);
  }

  @Patch("admin/borrow-requests/:id")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("LIBRARIAN")
  updateStatus(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateBorrowStatusDto) {
    return this.borrowRequestsService.updateStatus(id, dto.status);
  }
}