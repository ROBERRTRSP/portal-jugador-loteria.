import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { BetTypesService } from './bet-types.service';
import { CreateBetTypeDto } from './dto/create-bet-type.dto';
import { UpdateBetTypeDto } from './dto/update-bet-type.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleSlug } from '../../common/enums/role.enum';

@ApiTags('bet-types')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleSlug.ADMIN, RoleSlug.SUPERVISOR)
@Controller('bet-types')
export class BetTypesController {
  constructor(private readonly betTypesService: BetTypesService) {}

  @Post()
  @ApiOperation({ summary: 'Crear tipo de jugada' })
  create(@Body() dto: CreateBetTypeDto) {
    return this.betTypesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar tipos de jugada' })
  findAll() {
    return this.betTypesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver tipo de jugada' })
  findOne(@Param('id') id: string) {
    return this.betTypesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar tipo de jugada' })
  update(@Param('id') id: string, @Body() dto: UpdateBetTypeDto) {
    return this.betTypesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar (soft) tipo de jugada' })
  remove(@Param('id') id: string) {
    return this.betTypesService.remove(id);
  }
}
