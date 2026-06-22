import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  sku?: string;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsInt()
  @Min(0)
  costPriceInPaise: number;

  @IsInt()
  @Min(0)
  sellingPriceInPaise: number;

  @IsString()
  @IsNotEmpty()
  gstSlabId: string;

  @IsNumber()
  @Min(0)
  stockQty: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lowStockThreshold?: number;
}

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsString()
  sku?: string;

  @IsOptional()
  @IsString()
  unit?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  costPriceInPaise?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  sellingPriceInPaise?: number;

  @IsOptional()
  @IsString()
  gstSlabId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  stockQty?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  lowStockThreshold?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListProductsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;

  @IsOptional()
  @IsString()
  search?: string;
}

export class SyncProductsQueryDto {
  @IsOptional()
  @IsString()
  since?: string;
}

const MANUAL_STOCK_REASONS = [
  'MANUAL_CORRECTION',
  'DAMAGE',
  'EXPIRY',
  'OTHER',
] as const;

export class AdjustStockDto {
  @IsNumber()
  deltaQty: number;

  @IsIn(MANUAL_STOCK_REASONS)
  reason: (typeof MANUAL_STOCK_REASONS)[number];

  @IsOptional()
  @IsString()
  reasonNote?: string;
}
