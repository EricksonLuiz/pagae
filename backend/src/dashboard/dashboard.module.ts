import { Module } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { DashboardController } from './dashboard.controller';
import { CasasModule } from '../casas/casas.module';

@Module({
  imports: [CasasModule],
  providers: [DashboardService],
  controllers: [DashboardController],
})
export class DashboardModule {}
