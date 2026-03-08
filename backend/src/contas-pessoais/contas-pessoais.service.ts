import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateContaPessoalDto } from './dto/create-conta-pessoal.dto';

@Injectable()
export class ContasPessoaisService {
  constructor(private prisma: PrismaService) {}

  async create(usuarioId: string, dto: CreateContaPessoalDto) {
    const valorParcela = dto.valor_total / dto.parcelas;
    return this.prisma.contaPessoal.create({
      data: {
        usuarioId,
        descricao: dto.descricao,
        valor_total: dto.valor_total,
        parcelas: dto.parcelas,
        valor_parcela: Math.round(valorParcela * 100) / 100,
        parcela_atual: 1,
        mes_referencia: dto.mes_referencia,
        data_vencimento: dto.data_vencimento ? new Date(dto.data_vencimento) : null,
      },
    });
  }

  async findAll(usuarioId: string) {
    return this.prisma.contaPessoal.findMany({
      where: { usuarioId },
      orderBy: { criado_em: 'desc' },
    });
  }

  async findProximasVencimento(usuarioId: string, dias: number = 7) {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const limite = new Date();
    limite.setDate(limite.getDate() + dias);
    limite.setHours(23, 59, 59, 999);

    return this.prisma.contaPessoal.findMany({
      where: {
        usuarioId,
        data_vencimento: {
          gte: hoje,
          lte: limite,
        },
      },
    });
  }
}
