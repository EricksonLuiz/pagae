import { Module } from '@nestjs/common';
import { RateiosService } from './rateios.service';
import { RateiosController } from './rateios.controller';
import { CasasModule } from '../casas/casas.module';
import { NotificacoesModule } from '../notificacoes/notificacoes.module';

@Module({
  imports: [CasasModule, NotificacoesModule],
  providers: [RateiosService],
  controllers: [RateiosController],
  exports: [RateiosService],
})
export class RateiosModule {}
