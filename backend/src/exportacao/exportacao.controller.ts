import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ExportacaoService } from './exportacao.service';

@Controller('casas/:casaId/exportar')
@UseGuards(JwtAuthGuard)
export class ExportacaoController {
  constructor(private exportacaoService: ExportacaoService) {}

  @Get('csv')
  async exportarCSV(
    @Param('casaId') casaId: string,
    @CurrentUser() user: { id: string },
    @Query('mes') mes: string | undefined,
    @Res() res: Response,
  ) {
    const csv = await this.exportacaoService.exportarCSV(casaId, user.id, mes);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=despesas.csv');
    res.send(csv);
  }

  @Get('excel')
  async exportarExcel(
    @Param('casaId') casaId: string,
    @CurrentUser() user: { id: string },
    @Query('mes') mes: string | undefined,
    @Res() res: Response,
  ) {
    const buffer = await this.exportacaoService.exportarExcel(casaId, user.id, mes);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=despesas.xlsx');
    res.send(Buffer.from(buffer));
  }
}
