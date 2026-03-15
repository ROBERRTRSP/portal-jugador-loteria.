import { Controller, Get, Post, Body, Patch, Param, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PayoutConfigsService } from './payout-configs.service';
import { CreatePayoutConfigDto } from './dto/create-payout-config.dto';
import { UpdatePayoutConfigDto } from './dto/update-payout-config.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleSlug } from '../../common/enums/role.enum';

@ApiTags('payout-configs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleSlug.ADMIN, RoleSlug.SUPERVISOR)
@Controller('payout-configs')
export class PayoutConfigsController {
  constructor(private readonly payoutConfigsService: PayoutConfigsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear configuración de pago' })
  create(@Body() dto: CreatePayoutConfigDto) {
    return this.payoutConfigsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar configuraciones de pago' })
  findAll() {
    return this.payoutConfigsService.findAll();
  }

  @Get('effective')
  @ApiOperation({ summary: 'Obtener configuración efectiva' })
  getEffective(
    @Query('betTypeId') betTypeId: string,
    @Query('lotteryId') lotteryId: string | undefined,
    @Query('variant') variant: string,
    @Query('date') date?: string,
  ) {
    return this.payoutConfigsService.getEffective(
      betTypeId,
      lotteryId ?? null,
      variant ?? 'default',
      date ? new Date(date) : undefined,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver configuración de pago' })
  findOne(@Param('id') id: string) {
    return this.payoutConfigsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar configuración de pago' })
  update(@Param('id') id: string, @Body() dto: UpdatePayoutConfigDto) {
    return this.payoutConfigsService.update(id, dto);
  }
}