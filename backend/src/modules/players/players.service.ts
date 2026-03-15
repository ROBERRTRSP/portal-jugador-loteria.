import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { RoleSlug } from '../../common/enums/role.enum';
import { AuditService } from '../audit/audit.service';
import { CreatePlayerDto } from './dto/create-player.dto';
import { UpdatePlayerDto } from './dto/update-player.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class PlayersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(dto: CreatePlayerDto, createdByUserId?: string) {
    const role = await this.prisma.role.findFirst({
      where: { slug: RoleSlug.PLAYER, deletedAt: null },
    });
    if (!role) throw new BadRequestException('Rol jugador no configurado');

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
      const player = await tx.player.create({
        data: {
          userId: user.id,
          fullName: dto.fullName,
          phone: dto.phone ?? null,
          balancePts: 0,
          status: 'active',
        },
        include: {
          user: { select: { id: true, email: true, status: true } },
        },
      });
      return { user, player };
    });

    await this.audit.log({
      userId: createdByUserId ?? undefined,
      action: 'create_player',
      entityType: 'player',
      entityId: result.player.id,
      payload: { email: dto.email, fullName: dto.fullName },
    });

    return result.player;
  }

  async findAll(query: PaginationDto) {
    const { skip, take } = paginate(query.page, query.limit);
    const [items, total] = await Promise.all([
      this.prisma.player.findMany({
        where: { deletedAt: null },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, status: true } },
        },
      }),
      this.prisma.player.count({ where: { deletedAt: null } }),
    ]);
    return {
      items: items.map((p) => ({ ...p, balancePts: Number(p.balancePts) })),
      total,
    };
  }

  async findOne(id: string) {
    const player = await this.prisma.player.findFirst({
      where: { id, deletedAt: null },
      include: {
        user: { select: { id: true, email: true, status: true, createdAt: true } },
      },
    });
    if (!player) throw new NotFoundException('Jugador no encontrado');
    return { ...player, balancePts: Number(player.balancePts) };
  }

  async update(id: string, dto: UpdatePlayerDto, updatedByUserId?: string) {
    const player = await this.findOne(id);
    const updated = await this.prisma.player.update({
      where: { id },
      data: {
        fullName: dto.fullName ?? player.fullName,
        phone: dto.phone !== undefined ? dto.phone : player.phone,
      },
      include: {
        user: { select: { id: true, email: true, status: true } },
      },
    });

    await this.audit.log({
      userId: updatedByUserId,
      action: 'update_player',
      entityType: 'player',
      entityId: id,
      payload: dto ? { ...dto } : undefined,
    });

    return { ...updated, balancePts: Number(updated.balancePts) };
  }
}
