import { Controller, Get, Put, Body, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RateiosService } from './rateios.service';

@Controller('casas/:casaId')
@UseGuards(JwtAuthGuard)
export class RateiosController {
  constructor(private rateiosService: RateiosService) {}

  @Put('liquidacao/pagar')
  pagarLiquidacao(
    @Param('casaId') casaId: string,
    @Body() body: { pagadorId: string; recebedorId: string; mes: string },
    @CurrentUser() user: { id: string },
  ) {
    return this.rateiosService.pagarLiquidacao(casaId, body.pagadorId, body.recebedorId, body.mes, user.id);
  }

  @Put('liquidacao/estornar')
  estornarLiquidacao(
    @Param('casaId') casaId: string,
    @Body() body: { pagadorId: string; recebedorId: string; mes: string },
    @CurrentUser() user: { id: string },
  ) {
    return this.rateiosService.estornarLiquidacao(casaId, body.pagadorId, body.recebedorId, body.mes, user.id);
  }

  @Put('rateios/:rateioId/pagar')
  marcarComoPago(@Param('casaId') casaId: string, @Param('rateioId') rateioId: string, @CurrentUser() user: { id: string }) {
    return this.rateiosService.marcarComoPago(casaId, rateioId, user.id);
  }

  @Put('rateios/:rateioId/confirmar')
  confirmarPagamento(@Param('casaId') casaId: string, @Param('rateioId') rateioId: string, @CurrentUser() user: { id: string }) {
    return this.rateiosService.confirmarPagamento(casaId, rateioId, user.id);
  }

  @Get('liquidacao')
  getLiquidacao(
    @Param('casaId') casaId: string,
    @CurrentUser() user: { id: string },
    @Query('mes') mes?: string,
  ) {
    return this.rateiosService.getLiquidacao(casaId, user.id, mes);
  }

  @Get('rateios')
  getRateios(
    @Param('casaId') casaId: string,
    @CurrentUser() user: { id: string },
    @Query('membroId') membroId?: string,
  ) {
    return this.rateiosService.getRateiosPorMembro(casaId, user.id, membroId);
  }
}
