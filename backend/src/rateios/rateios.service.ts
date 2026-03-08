import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CasasService } from '../casas/casas.service';
import { NotificacoesService } from '../notificacoes/notificacoes.service';

@Injectable()
export class RateiosService {
  constructor(
    private prisma: PrismaService,
    private casasService: CasasService,
    private notificacoesService: NotificacoesService,
  ) {}

  async marcarComoPago(casaId: string, rateioId: string, usuarioId: string) {
    await this.casasService.ensureMembro(casaId, usuarioId);
    const rateio = await this.prisma.rateio.findUnique({
      where: { id: rateioId },
      include: {
        despesa: { include: { rateios: { include: { membro: true } } } },
        membro: true,
      },
    });
    if (!rateio) throw new NotFoundException('Rateio não encontrado');
    if (rateio.despesa.casaId !== casaId) throw new ForbiddenException('Rateio não pertence a esta casa');
    if (rateio.membro.usuarioId !== usuarioId) {
      throw new ForbiddenException('Você só pode marcar seus próprios rateios');
    }

    await this.prisma.rateio.update({
      where: { id: rateioId },
      data: { status: 'aguardando_confirmacao', data_pagamento: new Date() },
    });

    const quemRecebe = rateio.despesa.rateios.find((r) => r.membro.id === rateio.despesa.quem_pagou);
    if (quemRecebe) {
      await this.notificacoesService.create(
        quemRecebe.membro.usuarioId,
        'pagamento_recebido',
        `${rateio.membro.nome} marcou o pagamento como realizado. Confirme o recebimento.`,
      );
    }

    return this.prisma.rateio.findUnique({
      where: { id: rateioId },
      include: { despesa: true, membro: true },
    });
  }

  async confirmarPagamento(casaId: string, rateioId: string, usuarioId: string) {
    await this.casasService.ensureMembro(casaId, usuarioId);
    const rateio = await this.prisma.rateio.findUnique({
      where: { id: rateioId },
      include: { despesa: true, membro: true },
    });
    if (!rateio) throw new NotFoundException('Rateio não encontrado');
    if (rateio.despesa.casaId !== casaId) throw new ForbiddenException('Rateio não pertence a esta casa');

    const quemPagouMembro = await this.prisma.membro.findUnique({
      where: { id: rateio.despesa.quem_pagou },
    });
    if (!quemPagouMembro || quemPagouMembro.usuarioId !== usuarioId) {
      throw new ForbiddenException('Apenas quem recebeu pode confirmar o pagamento');
    }

    if (rateio.status !== 'aguardando_confirmacao') {
      throw new ForbiddenException('Este rateio não está aguardando confirmação');
    }

    await this.prisma.rateio.update({
      where: { id: rateioId },
      data: { status: 'confirmado' },
    });

    await this.notificacoesService.create(
      rateio.membro.usuarioId,
      'pagamento_confirmado',
      `${quemPagouMembro.nome} confirmou o recebimento do seu pagamento.`,
    );

    return this.prisma.rateio.findUnique({
      where: { id: rateioId },
      include: { despesa: true, membro: true },
    });
  }

  async getLiquidacao(casaId: string, usuarioId: string, mesReferencia?: string) {
    await this.casasService.ensureMembro(casaId, usuarioId);

    const membros = await this.prisma.membro.findMany({
      where: { casaId, ativo: true },
      include: { rateios: { include: { despesa: true } } },
    });

    const whereDespesa: { casaId: string; mes_referencia?: string } = { casaId };
    if (mesReferencia) whereDespesa.mes_referencia = mesReferencia;

    const despesas = await this.prisma.despesa.findMany({
      where: whereDespesa,
      include: { rateios: true },
    });

    const saldos: Record<string, number> = {};
    membros.forEach((m) => (saldos[m.id] = 0));

    for (const despesa of despesas) {
      const valorPorPessoa = despesa.valor / despesa.rateios.length;
      const quemPagouId = despesa.quem_pagou;

      for (const rateio of despesa.rateios) {
        if (rateio.status === 'confirmado') continue;
        const deve = valorPorPessoa;
        saldos[rateio.membroId] -= deve;
        saldos[quemPagouId] += deve;
      }
    }

    const pagadores = Object.entries(saldos)
      .filter(([, v]) => v < -0.01)
      .map(([membroId, valor]) => ({ membroId, valor: Math.abs(valor) }));
    const recebedores = Object.entries(saldos)
      .filter(([, v]) => v > 0.01)
      .map(([membroId, valor]) => ({ membroId, valor }));

    const pagamentos = this.calcularMenorQuantidadePagamentos(pagadores, recebedores, membros);

    const membrosMap = Object.fromEntries(membros.map((m) => [m.id, m]));

    return {
      saldos: Object.entries(saldos).map(([membroId, valor]) => ({
        membro: membrosMap[membroId],
        saldo: Math.round(valor * 100) / 100,
      })),
      pagamentos: pagamentos.map((p) => ({
        pagador: membrosMap[p.pagadorId],
        recebedor: membrosMap[p.recebedorId],
        valor: p.valor,
      })),
    };
  }

  private calcularMenorQuantidadePagamentos(
    pagadores: { membroId: string; valor: number }[],
    recebedores: { membroId: string; valor: number }[],
    membros: { id: string }[],
  ): { pagadorId: string; recebedorId: string; valor: number }[] {
    const pagamentos: { pagadorId: string; recebedorId: string; valor: number }[] = [];
    const deve: Record<string, number> = {};
    const recebe: Record<string, number> = {};

    pagadores.forEach((p) => (deve[p.membroId] = p.valor));
    recebedores.forEach((r) => (recebe[r.membroId] = r.valor));

    const pagadorIds = Object.keys(deve);
    const recebedorIds = Object.keys(recebe);

    let i = 0;
    let j = 0;

    while (i < pagadorIds.length && j < recebedorIds.length) {
      const pagadorId = pagadorIds[i];
      const recebedorId = recebedorIds[j];
      const valorDeve = deve[pagadorId];
      const valorRecebe = recebe[recebedorId];
      const valor = Math.min(valorDeve, valorRecebe);

      if (valor > 0.01) {
        pagamentos.push({ pagadorId, recebedorId, valor: Math.round(valor * 100) / 100 });
      }

      deve[pagadorId] -= valor;
      recebe[recebedorId] -= valor;

      if (deve[pagadorId] < 0.01) i++;
      if (recebe[recebedorId] < 0.01) j++;
    }

    return pagamentos;
  }

  async getRateiosPorMembro(casaId: string, usuarioId: string, membroId?: string) {
    await this.casasService.ensureMembro(casaId, usuarioId);

    const membro = await this.prisma.membro.findFirst({
      where: { casaId, usuarioId },
      include: { rateios: { include: { despesa: true } } },
    });
    if (!membro) throw new NotFoundException('Membro não encontrado');

    const rateios = membroId && membroId !== membro.id
      ? await this.prisma.rateio.findMany({
          where: { membroId },
          include: { despesa: true, membro: true },
        })
      : membro.rateios;

    return rateios.filter((r) => r.despesa.casaId === casaId);
  }
}
