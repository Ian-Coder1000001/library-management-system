import { IsInt, Matches } from "class-validator";

export class CreateBookingDto {
  @IsInt()
  spaceId!: number;

  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: "date must look like 2026-12-31" })
  date!: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: "startTime must look like 09:30" })
  startTime!: string;

  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: "endTime must look like 10:30" })
  endTime!: string;
}