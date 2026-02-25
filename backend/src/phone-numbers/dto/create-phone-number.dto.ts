import { IsString, IsEnum, IsOptional, IsBoolean, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PhoneCategory } from '@prisma/client';

export class CreatePhoneNumberDto {
  @ApiProperty({ example: '1-800-555-0100' })
  @IsString()
  number: string;

  @ApiProperty({ example: 'Energy Assistance Main Line' })
  @IsString()
  label: string;

  @ApiProperty({ enum: PhoneCategory })
  @IsEnum(PhoneCategory)
  category: PhoneCategory;

  @ApiPropertyOptional({ example: 'CA' })
  @IsOptional()
  @IsString()
  state?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  activeFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  activeTo?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isReadToCustomer?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  changeNote?: string;
}
