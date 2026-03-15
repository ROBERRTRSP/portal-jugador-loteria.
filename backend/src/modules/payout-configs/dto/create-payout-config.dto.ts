import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, Min, IsBoolean, IsOptional, IsUUID, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePayoutConfigDto {
  @ApiProperty()
  @IsUUID()
  betTypeId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  lotteryId?: string;

  @ApiProperty({ description: 'Ej: default, directo, etc.' })
  @IsString()
  variant: string;

  @ApiProperty({ description: 'Multiplicador del monto apostado' })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  multiplier: number;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ example: '2025-01-01' })
  @IsDateString()
  validFrom: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  validTo?: string;
}
