import { Module } from '@nestjs/common';
import { DespesasRecorrentesService } from './despesas-recorrentes.service';
import { DespesasRecorrentesController } from './despesas-recorrentes.controller';
import { CasasModule } from '../casas/casas.module';

@Module({
  imports: [CasasModule],
  providers: [DespesasRecorrentesService],
  controllers: [DespesasRecorrentesController],
  exports: [DespesasRecorrentesService],
})
export class DespesasRecorrentesModule {}
