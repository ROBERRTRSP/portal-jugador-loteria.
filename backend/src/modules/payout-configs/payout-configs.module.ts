import { Module } from '@nestjs/common';
import { PayoutConfigsController } from './payout-configs.controller';
import { PayoutConfigsService } from './payout-configs.service';

@Module({
  controllers: [PayoutConfigsController],
  providers: [PayoutConfigsService],
  exports: [PayoutConfigsService],
})
export class PayoutConfigsModule {}
