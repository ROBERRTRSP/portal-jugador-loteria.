import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { PayoutConfigsService } from '../payout-configs/payout-configs.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';
import { normalizeBetNumbers } from '../../common/utils/normalize-bet.util';

function generateTicketNumber(): string {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 6);
  return `T-${t}-${r}`.toUpperCase();
}

@Injectable()
export class TicketsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly payoutConfigs: PayoutConfigsService,
  ) {}

  async create(dto: CreateTicketDto, createdByUserId?: string) {
    const player = await this.prisma.player.findFirst({
      where: { id: dto.playerId, deletedAt: null },
      include: { user: true },
    });
    if (!player || player.status !== 'active') {
      throw new BadRequestException('Jugador no encontrado o inactivo');
    }

    if (dto.cashierId) {
      const cashier = await this.prisma.cashier.findFirst({
        where: { id: dto.cashierId, deletedAt: null },
      });
      if (!cashier || cashier.status !== 'active') {
        throw new BadRequestException('Cajero no encontrado o inactivo');
      }
    }

    const itemsWithPayout: Array<{
      lotteryId: string;
      betTypeId: string;
      numbers: string;
      amountPts: number;
      potentialPayoutPts: number;
    }> = [];

    for (const item of dto.items) {
      const lottery = await this.prisma.lottery.findFirst({
        where: { id: item.lotteryId, deletedAt: null },
      });
      if (!lottery || !lottery.isActive) {
        throw new BadRequestException(`Lotería ${item.lotteryId} no encontrada o inactiva`);
      }

      const betType = await this.prisma.betType.findFirst({
        where: { id: item.betTypeId, deletedAt: null },
      });
      if (!betType || !betType.isActive) {
        throw new BadRequestException(`Tipo de jugada ${item.betTypeId} no encontrado o inactivo`);
      }

      const minPts = Number(betType.minAmountPts);
      const maxPts = Number(betType.maxAmountPts);
      if (item.amountPts < minPts || item.amountPts > maxPts) {
        throw new BadRequestException(
          `Monto ${item.amountPts} fuera de rango [${minPts}, ${maxPts}] para tipo ${betType.slug}`,
        );
      }

      const numbersNormalized = normalizeBetNumbers(item.numbers);
      const count = numbersNormalized.split(/[\s,-]+/).filter(Boolean).length;
      if (count !== betType.numbersCount) {
        throw new BadRequestException(
          `Tipo ${betType.slug} requiere ${betType.numbersCount} número(s), recibidos: ${count}`,
        );
      }

      const payoutConfig = await this.payoutConfigs.getEffective(
        item.betTypeId,
        item.lotteryId,
        'default',
      );
      if (!payoutConfig) {
        throw new BadRequestException(
          `No hay configuración de pago para tipo ${betType.slug} y lotería ${lottery.code}`,
        );
      }

      const multiplier = Number(payoutConfig.multiplier);
      const potentialPayoutPts = Math.round(item.amountPts * multiplier * 100) / 100;

      itemsWithPayout.push({
        lotteryId: item.lotteryId,
        betTypeId: item.betTypeId,
        numbers: numbersNormalized,
        amountPts: item.amountPts,
        potentialPayoutPts,
      });
    }

    const totalAmountPts = itemsWithPayout.reduce((s, i) => s + i.amountPts, 0);
    let number = generateTicketNumber();
    while (await this.prisma.ticket.findUnique({ where: { number } })) {
      number = generateTicketNumber();
    }

    const ticket = await this.prisma.$transaction(async (tx) => {
      const t = await tx.ticket.create({
        data: {
          number,
          playerId: dto.playerId,
          cashierId: dto.cashierId ?? null,
          totalAmountPts,
          status: 'pending',
        },
      });
      await tx.ticketItem.createMany({
        data: itemsWithPayout.map((i) => ({
          ticketId: t.id,
          lotteryId: i.lotteryId,
          betTypeId: i.betTypeId,
          numbers: i.numbers,
          amountPts: i.amountPts,
          potentialPayoutPts: i.potentialPayoutPts,
        })),
      });
      return tx.ticket.findUnique({
        where: { id: t.id },
        include: { items: true, player: true, cashier: true },
      });
    });

    await this.audit.log({
      userId: createdByUserId,
      action: 'create_ticket',
      entityType: 'ticket',
      entityId: ticket!.id,
      payload: { number: ticket!.number, playerId: dto.playerId, totalAmountPts },
    });

    return {
      ...ticket,
      totalAmountPts: Number(ticket!.totalAmountPts),
      items: ticket!.items.map((i) => ({
        ...i,
        amountPts: Number(i.amountPts),
        potentialPayoutPts: i.potentialPayoutPts != null ? Number(i.potentialPayoutPts) : null,
      })),
    };
  }

  async findAll(query: PaginationDto) {
    const { skip, take } = paginate(query.page, query.limit);
    const [items, total] = await Promise.all([
      this.prisma.ticket.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          player: { select: { id: true, fullName: true }, include: { user: { select: { email: true } } } },
          cashier: { select: { id: true, fullName: true } },
          items: true,
        },
      }),
      this.prisma.ticket.count(),
    ]);
    return {
      items: items.map((t) => ({
        ...t,
        totalAmountPts: Number(t.totalAmountPts),
        items: t.items.map((i) => ({
          ...i,
          amountPts: Number(i.amountPts),
          potentialPayoutPts: i.potentialPayoutPts != null ? Number(i.potentialPayoutPts) : null,
        })),
      })),
      total,
    };
  }

  async findOne(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        player: { include: { user: { select: { email: true } } } },
        cashier: true,
        items: { include: { lottery: true, betType: true } },
      },
    });
    if (!ticket) throw new NotFoundException('Ticket no encontrado');
    return {
      ...ticket,
      totalAmountPts: Number(ticket.totalAmountPts),
      items: ticket.items.map((i) => ({
        ...i,
        amountPts: Number(i.amountPts),
        potentialPayoutPts: i.potentialPayoutPts != null ? Number(i.potentialPayoutPts) : null,
      })),
    };
  }
}
