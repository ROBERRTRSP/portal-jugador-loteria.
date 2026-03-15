import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, IsNumber, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTicketItemDto {
  @ApiProperty()
  @IsUUID()
  lotteryId: string;

  @ApiProperty()
  @IsUUID()
  betTypeId: string;

  @ApiProperty({ description: 'Números de la jugada, ej: 12, 34-56' })
  @IsString()
  numbers: string;

  @ApiProperty()
  @Type(() => Number)
  @IsNumber()
  @Min(0.01)
  amountPts: number;
}
