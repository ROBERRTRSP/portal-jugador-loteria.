import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { RoleSlug } from '../../common/enums/role.enum';

@ApiTags('roles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleSlug.ADMIN, RoleSlug.SUPERVISOR)
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  @Get('permissions')
  @ApiOperation({ summary: 'Listar todos los permisos' })
  listPermissions() {
    return this.rolesService.listPermissions();
  }

  @Get()
  @ApiOperation({ summary: 'Listar roles con permisos' })
  findAll() {
    return this.rolesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Ver rol por id' })
  findOne(@Param('id') id: string) {
    return this.rolesService.findOne(id);
  }
}
