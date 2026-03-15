import { Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PaginationDto, paginate } from '../../common/dto/pagination.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const hash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash: hash,
        roleId: dto.roleId,
        status: dto.status ?? 'active',
      },
      select: {
        id: true,
        email: true,
        roleId: true,
        status: true,
        createdAt: true,
        role: { select: { name: true, slug: true } },
      },
    });
  }

  async findAll(query: PaginationDto) {
    const { skip, take } = paginate(query.page, query.limit);
    const [items, total] = await Promise.all([
      this.prisma.user.findMany({
        where: { deletedAt: null },
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          roleId: true,
          status: true,
          createdAt: true,
          role: { select: { name: true, slug: true } },
        },
      }),
      this.prisma.user.count({ where: { deletedAt: null } }),
    ]);
    return { items, total };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        email: true,
        roleId: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        role: { select: { name: true, slug: true } },
      },
    });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id);
    const data: { email?: string; passwordHash?: string; roleId?: string; status?: string } = {};
    if (dto.email != null) data.email = dto.email;
    if (dto.roleId != null) data.roleId = dto.roleId;
    if (dto.status != null) data.status = dto.status;
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        roleId: true,
        status: true,
        updatedAt: true,
        role: { select: { name: true, slug: true } },
      },
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.prisma.user.update({
      where: { id },
      data: { deletedAt: new Date() },
      select: { id: true, deletedAt: true },
    });
  }
}
