import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
} from 'class-validator';

export class CreateStaffDto {
  @IsString()
  @Matches(/^\d{10}$/, { message: 'Phone must be a 10-digit number' })
  phone: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  shopId?: string;

  @IsOptional()
  @IsBoolean()
  canViewStock?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewSupplier?: boolean;
}

export class UpdateStaffDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  name?: string;

  @IsOptional()
  @IsBoolean()
  canViewStock?: boolean;

  @IsOptional()
  @IsBoolean()
  canViewSupplier?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class ListStaffQueryDto {
  @IsOptional()
  @IsString()
  shopId?: string;
}
