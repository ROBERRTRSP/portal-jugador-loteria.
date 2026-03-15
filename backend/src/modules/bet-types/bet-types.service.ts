import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateBetTypeDto } from './dto/create-bet-type.dto';
import { UpdateBetTypeDto } from './dto/update-bet-type.dto';

@Injectable()
export class BetTypesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateBetTypeDto) {
    return this.prisma.betType.create({
      data: {
        slug: dto.slug,
        name: dto.name,
        numbersCount: dto.numbersCount,
        minAmountPts: dto.minAmountPts ?? 0,
        maxAmountPts: dto.maxAmountPts,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async findAll() {
    return this.prisma.betType.findMany({
      where: { deletedAt: null },
      orderBy: { slug: 'asc' },
    });
  }

  async findOne(id: string) {
    const betType = await this.prisma.betType.findFirst({
      where: { id, deletedAt: null },
    });
    if (!betType) throw new NotFoundException('Tipo de jugada no encontrado');
    return betType;
  }

  async update(id: string, dto: UpdateBetTypeDto) {
    await this.findOne(id);
    return this.prisma.betType.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.betType.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true, deletedAt: true },
    });
  }
}
