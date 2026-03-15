import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { LotteriesService } from './lotteries.service';
import { CreateLotteryDto } from './dto/create-lottery.dto';
import { UpdateLotteryDto } from './dto/update-lottery.dto';
import { CreateLotteryScheduleDto } from './dto/create-lottery-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleSlug } from '../../common/enums/role.enum';

@ApiTags('lotteries')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleSlug.ADMIN, RoleSlug.SUPERVISOR)
@Controller('lotteries')
export class LotteriesController {
  constructor(private readonly lotteriesService: LotteriesService) {}

  @Post()
  @ApiOperation({ summary: 'Crear lotería' })
  create(@Body() dto: CreateLotteryDto) {
    return this.lotteriesService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar loterías' })
  findAll() {
    return this.lotteriesService.findAll();
  }

  @Post(':id/schedules')
  @ApiOperation({ summary: 'Agregar horario a lotería' })
  addSchedule(@Param('id') id: string, @Body() dto: CreateLotteryScheduleDto) {
    return this.lotteriesService.addSchedule(id, dto);
  }

  @Patch('schedules/:scheduleId')
  @ApiOperation({ summary: 'Actualizar horario' })
  updateSchedule(@Param('scheduleId') scheduleId: string, @Body() dto: UpdateScheduleDto) {
    return this.lotteriesService.updateSchedule(scheduleId, dto);
  }

  @Delete('schedules/:scheduleId')
  @ApiOperation({ summary: 'Eliminar horario' })
  removeSchedule(@Param('scheduleId') scheduleId: string) {
    return this.lotteriesService.removeSchedule(scheduleId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver lotería' })
  findOne(@Param('id') id: string) {
    return this.lotteriesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar lotería' })
  update(@Param('id') id: string, @Body() dto: UpdateLotteryDto) {
    return this.lotteriesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar (soft) lotería' })
  remove(@Param('id') id: string) {
    return this.lotteriesService.remove(id);
  }
}