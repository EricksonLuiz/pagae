import { Module } from '@nestjs/common';
import { ContasPessoaisService } from './contas-pessoais.service';
import { ContasPessoaisController } from './contas-pessoais.controller';

@Module({
  providers: [ContasPessoaisService],
  controllers: [ContasPessoaisController],
  exports: [ContasPessoaisService],
})
export class ContasPessoaisModule {}
