import { Module } from '@nestjs/common';
import { CashiersController } from './cashiers.controller';
import { CashiersService } from './cashiers.service';

@Module({
  controllers: [CashiersController],
  providers: [CashiersService],
  exports: [CashiersService],
})
export class CashiersModule {}
