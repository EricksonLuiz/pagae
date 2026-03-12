import { Controller, Get, Put, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { NotificacoesService } from './notificacoes.service';

@Controller('notificacoes')
@UseGuards(JwtAuthGuard)
export class NotificacoesController {
  constructor(private notificacoesService: NotificacoesService) {}

  @Get()
  findAll(
    @CurrentUser() user: { id: string },
    @Query('lido') lido?: string,
    @Query('page') page?: string,
  ) {
    const lidoFilter = lido === 'true' ? true : lido === 'false' ? false : undefined;
    const pageNum = page ? Math.max(1, parseInt(page, 10)) : 1;
    return this.notificacoesService.findAll(user.id, lidoFilter, pageNum);
  }

  @Put(':id/lido')
  marcarComoLida(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.notificacoesService.marcarComoLida(id, user.id);
  }

  @Put('marcar-todas')
  marcarTodasComoLidas(@CurrentUser() user: { id: string }) {
    return this.notificacoesService.marcarTodasComoLidas(user.id);
  }
}
