import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { CasasService } from './casas.service';
import { CreateCasaDto } from './dto/create-casa.dto';
import { UpdateCasaDto } from './dto/update-casa.dto';
import { AddMembroDto } from './dto/add-membro.dto';
import { UpdateMembroDto } from './dto/update-membro.dto';

@Controller('casas')
@UseGuards(JwtAuthGuard)
export class CasasController {
  constructor(private casasService: CasasService) {}

  @Post()
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateCasaDto) {
    return this.casasService.create(user.id, dto);
  }

  @Get()
  findAll(@CurrentUser() user: { id: string }) {
    return this.casasService.findAll(user.id);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.casasService.findOne(id, user.id);
  }

  @Put(':id')
  update(@Param('id') id: string, @CurrentUser() user: { id: string }, @Body() dto: UpdateCasaDto) {
    return this.casasService.update(id, user.id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.casasService.remove(id, user.id);
  }

  @Post(':id/membros')
  addMembro(@Param('id') id: string, @CurrentUser() user: { id: string }, @Body() dto: AddMembroDto) {
    return this.casasService.addMembro(id, user.id, dto);
  }

  @Put(':id/membros/:membroId')
  updateMembro(
    @Param('id') id: string,
    @Param('membroId') membroId: string,
    @CurrentUser() user: { id: string },
    @Body() dto: UpdateMembroDto,
  ) {
    return this.casasService.updateMembro(id, membroId, user.id, dto);
  }

  @Delete(':id/membros/:membroId')
  removeMembro(@Param('id') id: string, @Param('membroId') membroId: string, @CurrentUser() user: { id: string }) {
    return this.casasService.removeMembro(id, membroId, user.id);
  }

  @Post(':id/fechar-mes')
  fecharMes(@Param('id') id: string, @CurrentUser() user: { id: string }, @Body('mes_referencia') mesReferencia: string) {
    return this.casasService.fecharMes(id, user.id, mesReferencia);
  }
}
