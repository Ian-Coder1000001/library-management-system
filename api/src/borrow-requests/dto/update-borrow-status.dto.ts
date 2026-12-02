import { IsEnum } from "class-validator";
import { BorrowStatus } from "@prisma/client";

// Only the status can be sent. A fineAmount in the body is thrown away
// by the ValidationPipe (whitelist), because the server works it out itself.
export class UpdateBorrowStatusDto {
  @IsEnum(BorrowStatus)
  status!: BorrowStatus;
}