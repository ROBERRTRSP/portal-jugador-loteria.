import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { RoleSlug } from '../../common/enums/role.enum';
import { AuditService } from '../audit/audit.service';
import { CreateCashierDto } from './dto/create-cashier.dto';
import { UpdateCashierDto } from './dto/update-cashier.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class CashiersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreateCashierDto, createdByUserId?: string) {
    const role = await this.prisma.role.findFirst({
      where: { slug: RoleSlug.CASHIER, deletedAt: null },
    });
    if (!role) throw new BadRequestException('Rol cajero no configurado');

    const existing = await this.prisma.user.findFirst({
      where: { email: dto.email, deletedAt: null },
    });
    if (existing) throw new BadRequestException('Ya existe un usuario con ese email');

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const result = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: dto.email,
          passwordHash,
          roleId: role.id,
          status: 'active',
        },
      });
      const cashier = await tx.cashier.create({
        data: {
          userId: user.id,
          fullName: dto.fullName,
          phone: dto.phone ?? null,
          commissionPercent: dto.commissionPercent ?? 0,
          status: 'active',
        },
        include: {
          user: { select: { id: true, email: true, status: true } },
        },
      });
      return { user, cashier };
    });

    await this.audit.log({
      userId: createdByUserId ?? undefined,
      action: 'create_cashier',
      entityType: 'cashier',
      entityId: result.cashier.id,
      payload: { email: dto.email, fullName: dto.fullName },
    });

    return result.cashier;
  }

  async findAll(query: PaginationDto) {
    const { skip, take } = paginate(query.page, query.limit);
    const [items, total] = await Promise.all([
      this.prisma.cashier.findMany({
        where: { deletedAt: null },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, status: true } },
        },
      }),
      this.prisma.cashier.count({ where: { deletedAt: null } }),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const cashier = await this.prisma.cashier.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: { select: { id: true, email: true, status: true, createdAt: true } },
      },
    });
    if (!cashier) throw new NotFoundException('Cajero no encontrado');
    return {
      ...cashier,
      commissionPercent: Number(cashier.commissionPercent),
    };
  }

  async update(id: string, dto: UpdateCashierDto, updatedByUserId?: string) {
    const cashier = await this.findOne(id);
    const updated = await this.prisma.cashier.update({
      where: { id },
      data: {
        fullName: dto.fullName ?? cashier.fullName,
        phone: dto.phone !== undefined ? dto.phone : cashier.phone,
      },
      include: {
        user: { select: { id: true, email: true, status: true } },
      },
    });

    await this.audit.log({
      userId: updatedByUserId,
      action: 'update_cashier',
      entityType: 'cashier',
      entityId: id,
      payload: dto ? { ...dto } : undefined,
    });

    return updated;
  }

  async updateStatus(id: string, status: string, updatedByUserId?: string) {
    await this.findOne(id);
    const updated = await this.prisma.cashier.update({
      where: { id },
      data: { status },
      include: {
        user: { select: { id: true, email: true } },
      },
    });
    await this.prisma.user.update({
      where: { id: updated.userId },
      data: { status },
    });

    await this.audit.log({
      userId: updatedByUserId,
      action: 'update_cashier_status',
      entityType: 'cashier',
      entityId: id,
      payload: { status },
    });

    return updated;
  }

  async updateCommission(id: string, commissionPercent: number, updatedByUserId?: string) {
    await this.findOne(id);
    const updated = await this.prisma.cashier.update({
      where: { id },
      data: { commissionPercent },
      include: {
        user: { select: { id: true, email: true } },
      },
    });

    await this.audit.log({
      userId: updatedByUserId,
      action: 'update_cashier_commission',
      entityType: 'cashier',
      entityId: id,
      payload: { commissionPercent },
    });

    return { ...updated, commissionPercent: Number(updated.commissionPercent) };
  }
}
