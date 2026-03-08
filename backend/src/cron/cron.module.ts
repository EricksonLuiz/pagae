import { Module } from '@nestjs/common';
import { CronService } from './cron.service';
import { DespesasRecorrentesModule } from '../despesas-recorrentes/despesas-recorrentes.module';

@Module({
  imports: [DespesasRecorrentesModule],
  providers: [CronService],
})
export class CronModule {}
