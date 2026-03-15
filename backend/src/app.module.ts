import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import appConfig from './config/app.config';
import { PrismaModule } from './prisma/prisma.module';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RolesModule } from './modules/roles/roles.module';
import { CashiersModule } from './modules/cashiers/cashiers.module';
import { PlayersModule } from './modules/players/players.module';
import { LotteriesModule } from './modules/lotteries/lotteries.module';
import { BetTypesModule } from './modules/bet-types/bet-types.module';
import { PayoutConfigsModule } from './modules/payout-configs/payout-configs.module';
import { TicketsModule } from './modules/tickets/tickets.module';
import { AuditModule } from './modules/audit/audit.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
    }),
    PrismaModule,
    AuthModule,
    UsersModule,
    RolesModule,
    CashiersModule,
    PlayersModule,
    LotteriesModule,
    BetTypesModule,
    PayoutConfigsModule,
    TicketsModule,
    AuditModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
