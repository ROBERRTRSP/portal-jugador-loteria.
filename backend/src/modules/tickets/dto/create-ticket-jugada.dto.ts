import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, Min, IsIn, IsUUID } from 'class-validator';

export class CreateTicketJugadaDto {
  @ApiProperty()
  @IsUUID()
  loteriaId: string;

  @ApiProperty()
  @IsUUID()
  sorteoId: string;

  @ApiProperty({ enum: ['quiniela', 'pale', 'tripleta', 'superpale'] })
  @IsIn(['quiniela', 'pale', 'tripleta', 'superpale'])
  tipoApuesta: string;

  @ApiProperty({ example: '45', description: 'Quiniela: 2 dígitos. Pale/Tripleta: números separados por guión, ej. 12-34' })
  @IsString()
  numeros: string;

  @ApiProperty({ example: '45', description: 'Clave normalizada: quiniela "45", pale "12-34"' })
  @IsString()
  jugadaClave: string;

  @ApiProperty()
  @IsNumber()
  @Min(0.01)
  montoPts: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  orden?: number;
}
