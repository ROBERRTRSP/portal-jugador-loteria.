import { Module } from '@nestjs/common';
import { LotteriesController } from './lotteries.controller';
import { LotteriesService } from './lotteries.service';

@Module({
  controllers: [LotteriesController],
  providers: [LotteriesService],
  exports: [LotteriesService],
})
export class LotteriesModule {}
