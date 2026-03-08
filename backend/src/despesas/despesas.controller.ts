import { Controller, Get, Post, Put, Delete, Body, Param, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { DespesasService } from './despesas.service';
import { CreateDespesaDto } from './dto/create-despesa.dto';
import { UpdateDespesaDto } from './dto/update-despesa.dto';

@Controller('casas/:casaId/despesas')
@UseGuards(JwtAuthGuard)
export class DespesasController {
  constructor(private despesasService: DespesasService) {}

  @Post()
  create(
    @Param('casaId') casaId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: CreateDespesaDto,
  ) {
    return this.despesasService.create(casaId, user.id, dto);
  }

  @Get()
  findAll(
    @Param('casaId') casaId: string,
    @CurrentUser() user: { id: string },
    @Query('mes') mes?: string,
  ) {
    return this.despesasService.findAll(casaId, user.id, mes);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.despesasService.findOne(id, user.id);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateDespesaDto,
  ) {
    return this.despesasService.update(id, user.id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.despesasService.remove(id, user.id);
  }
}
