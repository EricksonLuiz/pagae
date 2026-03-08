import { Injectable, OnModuleInit } from '@nestjs/common';
import { DespesasRecorrentesService } from '../despesas-recorrentes/despesas-recorrentes.service';

@Injectable()
export class CronService implements OnModuleInit {
  constructor(private despesasRecorrentesService: DespesasRecorrentesService) {}

  async onModuleInit() {
    await this.despesasRecorrentesService.gerarDespesasDoMes();
    setInterval(() => this.despesasRecorrentesService.gerarDespesasDoMes(), 24 * 60 * 60 * 1000);
  }
}
