import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { DespesasRecorrentesService } from './despesas-recorrentes.service';

@Controller('casas/:casaId/despesas-recorrentes')
@UseGuards(JwtAuthGuard)
export class DespesasRecorrentesController {
  constructor(private despesasRecorrentesService: DespesasRecorrentesService) {}

  @Post()
  create(
    @Param('casaId') casaId: string,
    @CurrentUser() user: { id: string },
    @Body() body: { descricao: string; valor: number; categoria: string; dia_vencimento: number },
  ) {
    return this.despesasRecorrentesService.create(casaId, user.id, body);
  }

  @Get()
  findAll(@Param('casaId') casaId: string, @CurrentUser() user: { id: string }) {
    return this.despesasRecorrentesService.findAll(casaId, user.id);
  }
}
