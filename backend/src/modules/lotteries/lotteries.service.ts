import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateLotteryDto } from './dto/create-lottery.dto';
import { UpdateLotteryDto } from './dto/update-lottery.dto';
import { CreateLotteryScheduleDto } from './dto/create-lottery-schedule.dto';
import { UpdateScheduleDto } from './dto/update-schedule.dto';

@Injectable()
export class LotteriesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateLotteryDto) {
    return this.prisma.lottery.create({
      data: {
        name: dto.name,
        code: dto.code,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async findAll() {
    return this.prisma.lottery.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      include: { schedules: true },
    });
  }

  async findOne(id: string) {
    const lottery = await this.prisma.lottery.findFirst({
      where: { id, deletedAt: null },
      include: { schedules: true },
    });
    if (!lottery) throw new NotFoundException('Lotería no encontrada');
    return lottery;
  }

  async update(id: string, dto: UpdateLotteryDto) {
    await this.findOne(id);
    return this.prisma.lottery.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.lottery.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true, deletedAt: true },
    });
  }

  async addSchedule(lotteryId: string, dto: CreateLotteryScheduleDto) {
    await this.findOne(lotteryId);
    return this.prisma.lotterySchedule.create({
      data: {
        lotteryId,
        dayOfWeek: dto.dayOfWeek,
        openTime: dto.openTime,
        closeTime: dto.closeTime,
        drawTime: dto.drawTime,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateSchedule(scheduleId: string, dto: UpdateScheduleDto) {
    return this.prisma.lotterySchedule.update({
      where: { id: scheduleId },
      data: dto,
    });
  }

  async removeSchedule(scheduleId: string) {
    return this.prisma.lotterySchedule.delete({
      where: { id: scheduleId },
    });
  }
}
