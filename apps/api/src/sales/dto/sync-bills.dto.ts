import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

export class SyncBillLineItemDto {
  @IsString()
  @IsNotEmpty()
  productId: string;

  @IsNumber()
  @Min(0.001)
  quantity: number;

  @IsInt()
  @Min(0)
  unitPriceInPaise: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  discountInPaise?: number;

  @IsInt()
  @Min(0)
  gstRate: number;

  @IsInt()
  @Min(0)
  lineTotalInPaise: number;
}

export class SyncBillDto {
  @IsUUID()
  clientBillId: string;

  @IsString()
  @IsNotEmpty()
  shopId: string;

  @IsInt()
  @Min(0)
  subtotalInPaise: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  discountInPaise?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  taxInPaise?: number;

  @IsInt()
  @Min(0)
  totalInPaise: number;

  @IsString()
  @IsNotEmpty()
  paymentMethod: string;

  @IsDateString()
  createdAt: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SyncBillLineItemDto)
  lineItems: SyncBillLineItemDto[];
}

export class SyncBillsDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SyncBillDto)
  bills: SyncBillDto[];
}

export type BillSyncResultStatus = 'accepted' | 'duplicate' | 'rejected';

export interface BillSyncResult {
  clientBillId: string;
  status: BillSyncResultStatus;
  serverBillId?: string;
  reason?: string;
}
