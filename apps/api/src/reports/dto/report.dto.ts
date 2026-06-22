import { IsOptional, IsString } from 'class-validator';

export class DailyReportQueryDto {
  @IsOptional()
  @IsString()
  date?: string;
}
