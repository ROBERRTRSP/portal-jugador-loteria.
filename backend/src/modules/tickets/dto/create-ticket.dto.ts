import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsOptional, IsArray, ValidateNested, ArrayMinSize } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateTicketItemDto } from './create-ticket-item.dto';

export class CreateTicketDto {
  @ApiProperty()
  @IsUUID()
  playerId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  cashierId?: string;

  @ApiProperty({ type: [CreateTicketItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @ArrayMinSize(1)
  @Type(() => CreateTicketItemDto)
  items: CreateTicketItemDto[];
}
