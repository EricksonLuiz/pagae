import { Module } from '@nestjs/common';
import { CasasService } from './casas.service';
import { CasasController } from './casas.controller';

@Module({
  providers: [CasasService],
  controllers: [CasasController],
  exports: [CasasService],
})
export class CasasModule {}
