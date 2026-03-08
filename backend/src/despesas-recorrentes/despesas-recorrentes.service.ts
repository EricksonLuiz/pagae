import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CasasService } from '../casas/casas.service';

@Injectable()
export class DespesasRecorrentesService {
  constructor(
    private prisma: PrismaService,
    private casasService: CasasService,
  ) {}

  async create(casaId: string, usuarioId: string, data: { descricao: string; valor: number; categoria: string; dia_vencimento: number }) {
    await this.casasService.ensureAdmin(casaId, usuarioId);
    return this.prisma.despesaRecorrente.create({
      data: {
        casaId,
        descricao: data.descricao,
        valor: data.valor,
        categoria: data.categoria,
        dia_vencimento: data.dia_vencimento,
      },
    });
  }

  async findAll(casaId: string, usuarioId: string) {
    await this.casasService.ensureMembro(casaId, usuarioId);
    return this.prisma.despesaRecorrente.findMany({
      where: { casaId },
    });
  }

  async gerarDespesasDoMes() {
    const mesAtual = this.getMesAtual();
    const recorrentes = await this.prisma.despesaRecorrente.findMany({
      include: { casa: { include: { membros: { where: { ativo: true } } } } },
    });

    for (const rec of recorrentes) {
      const existe = await this.prisma.despesa.findFirst({
        where: { despesa_recorrente_id: rec.id, mes_referencia: mesAtual },
      });
      if (existe) continue;

      const [ano, mes] = mesAtual.split('-').map(Number);
      const dataVencimento = new Date(ano, mes - 1, Math.min(rec.dia_vencimento, 28));

      const primeiroMembro = rec.casa.membros[0];
      if (!primeiroMembro) continue;

      await this.prisma.despesa.create({
        data: {
          casaId: rec.casaId,
          descricao: rec.descricao,
          valor: rec.valor,
          categoria: rec.categoria,
          data_vencimento: dataVencimento,
          quem_pagou: primeiroMembro.id,
          mes_referencia: mesAtual,
          status: 'ativa',
          despesa_recorrente_id: rec.id,
          rateios: {
            create: rec.casa.membros.map((m) => ({
              membroId: m.id,
              valor: Math.round((rec.valor / rec.casa.membros.length) * 100) / 100,
              status: m.id === primeiroMembro.id ? 'confirmado' : 'pendente',
            })),
          },
        },
      });
    }
  }

  private getMesAtual(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }
}
