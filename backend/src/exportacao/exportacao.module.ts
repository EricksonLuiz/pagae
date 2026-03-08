import { Module } from '@nestjs/common';
import { ExportacaoService } from './exportacao.service';
import { ExportacaoController } from './exportacao.controller';
import { CasasModule } from '../casas/casas.module';

@Module({
  imports: [CasasModule],
  providers: [ExportacaoService],
  controllers: [ExportacaoController],
})
export class ExportacaoModule {}
