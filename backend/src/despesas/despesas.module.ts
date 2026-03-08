import { Module } from '@nestjs/common';
import { DespesasService } from './despesas.service';
import { DespesasController } from './despesas.controller';
import { CasasModule } from '../casas/casas.module';
import { NotificacoesModule } from '../notificacoes/notificacoes.module';

@Module({
  imports: [CasasModule, NotificacoesModule],
  providers: [DespesasService],
  controllers: [DespesasController],
  exports: [DespesasService],
})
export class DespesasModule {}
