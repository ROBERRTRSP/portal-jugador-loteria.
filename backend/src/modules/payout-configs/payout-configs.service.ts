import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreatePayoutConfigDto } from './dto/create-payout-config.dto';
import { UpdatePayoutConfigDto } from './dto/update-payout-config.dto';

@Injectable()
export class PayoutConfigsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePayoutConfigDto) {
    const validFrom = new Date(dto.validFrom);
    const validTo = dto.validTo ? new Date(dto.validTo) : null;
    return this.prisma.payoutConfig.create({
      data: {
        betTypeId: dto.betTypeId,
        lotteryId: dto.lotteryId ?? null,
        variant: dto.variant,
        multiplier: dto.multiplier,
        isActive: dto.isActive ?? true,
        validFrom,
        validTo,
      },
      include: {
        betType: { select: { slug: true, name: true } },
        lottery: { select: { code: true, name: true } },
      },
    });
  }

  async findAll() {
    return this.prisma.payoutConfig.findMany({
      orderBy: [{ betTypeId: 'asc' }, { lotteryId: 'asc' }, { validFrom: 'desc' }],
      include: {
        betType: { select: { slug: true, name: true } },
        lottery: { select: { code: true, name: true } },
      },
    });
  }

  async findOne(id: string) {
    const config = await this.prisma.payoutConfig.findUnique({
      where: { id },
      include: {
        betType: true,
        lottery: true,
      },
    });
    if (!config) throw new NotFoundException('Configuración de pago no encontrada');
    return config;
  }

  async update(id: string, dto: UpdatePayoutConfigDto) {
    await this.findOne(id);
    const data: {
      lotteryId?: string | null;
      variant?: string;
      multiplier?: number;
      isActive?: boolean;
      validFrom?: Date;
      validTo?: Date | null;
    } = {};
    if (dto.lotteryId !== undefined) data.lotteryId = dto.lotteryId;
    if (dto.variant !== undefined) data.variant = dto.variant;
    if (dto.multiplier !== undefined) data.multiplier = dto.multiplier;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.validFrom !== undefined) data.validFrom = new Date(dto.validFrom);
    if (dto.validTo !== undefined) data.validTo = dto.validTo ? new Date(dto.validTo) : null;
    return this.prisma.payoutConfig.update({
      where: { id },
      data,
      include: {
        betType: { select: { slug: true, name: true } },
        lottery: { select: { code: true, name: true } },
      },
    });
  }

  /** Configuración efectiva para betType + lottery + variant en la fecha dada (default hoy) */
  async getEffective(betTypeId: string, lotteryId: string | null, variant: string, date?: Date) {
    const refDate = date ?? new Date();
    const config = await this.prisma.payoutConfig.findFirst({
      where: {
        betTypeId,
        isActive: true,
        variant,
        validFrom: { lte: refDate },
        AND: [
          { OR: [{ validTo: null }, { validTo: { gte: refDate } }] },
          lotteryId
            ? { OR: [{ lotteryId: null }, { lotteryId }] }
            : { lotteryId: null },
        ],
      },
      orderBy: [{ lotteryId: 'desc' }, { validFrom: 'desc' }],
      take: 1,
      include: {
        betType: { select: { slug: true } },
        lottery: { select: { code: true } },
      },
    });
    return config;
  }
}
