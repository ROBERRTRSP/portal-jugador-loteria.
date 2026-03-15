import { Controller, Get, Post, Body, Patch, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { CashiersService } from './cashiers.service';
import { CreateCashierDto } from './dto/create-cashier.dto';
import { UpdateCashierDto } from './dto/update-cashier.dto';
import { UpdateCashierStatusDto } from './dto/update-cashier-status.dto';
import { UpdateCashierCommissionDto } from './dto/update-cashier-commission.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../common/decorators/current-user.decorator';
import { RoleSlug } from '../../common/enums/role.enum';

@ApiTags('cashiers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleSlug.ADMIN, RoleSlug.SUPERVISOR)
@Controller('cashiers')
export class CashiersController {
  constructor(private readonly cashiersService: CashiersService) {}

  @Post()
  @ApiOperation({ summary: 'Crear cajero (User + Cashier)' })
  create(@Body() dto: CreateCashierDto, @CurrentUser() user: JwtPayload) {
    return this.cashiersService.create(dto, user.sub);
  }

  @Get()
  @ApiOperation({ summary: 'Listar cajeros' })
  findAll(@Query() query: PaginationDto) {
    return this.cashiersService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver cajero' })
  findOne(@Param('id') id: string) {
    return this.cashiersService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Editar cajero' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateCashierDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.cashiersService.update(id, dto, user.sub);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Cambiar estado del cajero' })
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateCashierStatusDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.cashiersService.updateStatus(id, dto.status, user.sub);
  }

  @Patch(':id/commission')
  @ApiOperation({ summary: 'Cambiar comisión del cajero' })
  updateCommission(
    @Param('id') id: string,
    @Body() dto: UpdateCashierCommissionDto,
    @CurrentUser() user: JwtPayload,
  ) {
    return this.cashiersService.updateCommission(id, dto.commissionPercent, user.sub);
  }
}
