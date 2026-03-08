import { Controller, Get, Post, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { ContasPessoaisService } from './contas-pessoais.service';
import { CreateContaPessoalDto } from './dto/create-conta-pessoal.dto';

@Controller('contas-pessoais')
@UseGuards(JwtAuthGuard)
export class ContasPessoaisController {
  constructor(private contasPessoaisService: ContasPessoaisService) {}

  @Post()
  create(@CurrentUser() user: { id: string }, @Body() dto: CreateContaPessoalDto) {
    return this.contasPessoaisService.create(user.id, dto);
  }

  @Get()
  findAll(@CurrentUser() user: { id: string }) {
    return this.contasPessoaisService.findAll(user.id);
  }

  @Get('proximas-vencimento')
  findProximasVencimento(@CurrentUser() user: { id: string }) {
    return this.contasPessoaisService.findProximasVencimento(user.id);
  }
}
