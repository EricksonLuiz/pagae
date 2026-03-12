import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CasasService } from "../casas/casas.service";
import { NotificacoesService } from "../notificacoes/notificacoes.service";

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
    if (!rateio) throw new NotFoundException("Rateio não encontrado");
    if (rateio.despesa.casaId !== casaId)
      throw new ForbiddenException("Rateio não pertence a esta casa");
    if (rateio.membro.usuarioId !== usuarioId) {
      throw new ForbiddenException("Você só pode marcar seus próprios rateios");
    }

    await this.prisma.rateio.update({
      where: { id: rateioId },
      data: { status: "aguardando_confirmacao", data_pagamento: new Date() },
    });

    const quemRecebe = rateio.despesa.rateios.find(
      (r) => r.membro.id === rateio.despesa.quem_pagou,
    );
    if (quemRecebe) {
      await this.notificacoesService.create(
        quemRecebe.membro.usuarioId,
        "pagamento_recebido",
        `${rateio.membro.nome} marcou o pagamento como realizado. Confirme o recebimento.`,
      );
    }

    return this.prisma.rateio.findUnique({
      where: { id: rateioId },
      include: { despesa: true, membro: true },
    });
  }

  async confirmarPagamento(
    casaId: string,
    rateioId: string,
    usuarioId: string,
  ) {
    await this.casasService.ensureMembro(casaId, usuarioId);
    const rateio = await this.prisma.rateio.findUnique({
      where: { id: rateioId },
      include: { despesa: true, membro: true },
    });
    if (!rateio) throw new NotFoundException("Rateio não encontrado");
    if (rateio.despesa.casaId !== casaId)
      throw new ForbiddenException("Rateio não pertence a esta casa");

    const quemPagouMembro = await this.prisma.membro.findUnique({
      where: { id: rateio.despesa.quem_pagou },
    });
    if (!quemPagouMembro || quemPagouMembro.usuarioId !== usuarioId) {
      throw new ForbiddenException(
        "Apenas quem recebeu pode confirmar o pagamento",
      );
    }

    if (rateio.status !== "aguardando_confirmacao") {
      throw new ForbiddenException(
        "Este rateio não está aguardando confirmação",
      );
    }

    await this.prisma.rateio.update({
      where: { id: rateioId },
      data: { status: "confirmado" },
    });

    await this.notificacoesService.create(
      rateio.membro.usuarioId,
      "pagamento_confirmado",
      `${quemPagouMembro.nome} confirmou o recebimento do seu pagamento.`,
    );

    return this.prisma.rateio.findUnique({
      where: { id: rateioId },
      include: { despesa: true, membro: true },
    });
  }

  async getLiquidacao(
    casaId: string,
    usuarioId: string,
    mesReferencia?: string,
  ) {
    await this.casasService.ensureMembro(casaId, usuarioId);

    const membros = await this.prisma.membro.findMany({
      where: { casaId, ativo: true },
      include: { usuario: { select: { chave_pix: true } } },
    });

    const whereDespesa: { casaId: string; mes_referencia?: string } = {
      casaId,
    };
    if (mesReferencia) whereDespesa.mes_referencia = mesReferencia;

    const despesas = await this.prisma.despesa.findMany({
      where: whereDespesa,
    });

    const numPessoas = membros.length;
    if (numPessoas === 0) return { saldos: [], pagamentos: [] };

    // Total do mês: usa parcela mensal para parceladas, valor integral para simples
    const total = despesas.reduce((s, d) => {
      const valorMensal = d.quantidade_parcelas
        ? d.valor / d.quantidade_parcelas
        : d.valor;
      return s + valorMensal;
    }, 0);

    const valorPorPessoa = total / numPessoas;

    // Quanto cada membro efetivamente pagou no mês
    const pagoPorMembro: Record<string, number> = {};
    membros.forEach((m) => (pagoPorMembro[m.id] = 0));

    for (const despesa of despesas) {
      const valorMensal = despesa.quantidade_parcelas
        ? despesa.valor / despesa.quantidade_parcelas
        : despesa.valor;
      if (pagoPorMembro[despesa.quem_pagou] !== undefined) {
        pagoPorMembro[despesa.quem_pagou] += valorMensal;
      }
    }

    // saldo = quanto pagou − valor_por_pessoa
    // positivo → recebe dinheiro; negativo → deve dinheiro
    const saldos: Record<string, number> = {};
    membros.forEach((m) => {
      saldos[m.id] =
        Math.round(((pagoPorMembro[m.id] || 0) - valorPorPessoa) * 100) / 100;
    });

    const pagadores = Object.entries(saldos)
      .filter(([, v]) => v < -0.01)
      .map(([membroId, valor]) => ({ membroId, valor: Math.abs(valor) }));
    const recebedores = Object.entries(saldos)
      .filter(([, v]) => v > 0.01)
      .map(([membroId, valor]) => ({ membroId, valor }));

    const pagamentos = this.calcularMenorQuantidadePagamentos(
      pagadores,
      recebedores,
      membros,
    );

    const membrosMap = Object.fromEntries(membros.map((m) => [m.id, m]));

    // Enriquecer cada pagamento com status e chave_pix
    const pagamentosEnriquecidos = await Promise.all(
      pagamentos.map(async (p) => {
        const whereBase = {
          membroId: p.pagadorId,
          despesa: {
            casaId,
            ...(mesReferencia ? { mes_referencia: mesReferencia } : {}),
            quem_pagou: p.recebedorId,
          },
        };
        const pendentes = await this.prisma.rateio.count({ where: { ...whereBase, status: 'pendente' } });
        const aguardando = await this.prisma.rateio.count({ where: { ...whereBase, status: 'aguardando_confirmacao' } });
        let status = 'confirmado';
        if (pendentes > 0) status = 'pendente';
        else if (aguardando > 0) status = 'aguardando_confirmacao';

        const recebedor = membrosMap[p.recebedorId];
        const chavePix = recebedor.chave_pix || recebedor.usuario?.chave_pix || null;

        return {
          pagador: membrosMap[p.pagadorId],
          recebedor: { ...recebedor, chave_pix: chavePix },
          valor: p.valor,
          status,
        };
      }),
    );

    return {
      saldos: Object.entries(saldos).map(([membroId, valor]) => ({
        membro: membrosMap[membroId],
        saldo: Math.round(valor * 100) / 100,
      })),
      pagamentos: pagamentosEnriquecidos,
    };
  }

  async pagarLiquidacao(
    casaId: string,
    pagadorId: string,
    recebedorId: string,
    mes: string,
    usuarioId: string,
  ) {
    await this.casasService.ensureMembro(casaId, usuarioId);
    await this.prisma.rateio.updateMany({
      where: {
        membroId: pagadorId,
        status: 'pendente',
        despesa: { casaId, mes_referencia: mes, quem_pagou: recebedorId },
      },
      data: { status: 'aguardando_confirmacao', data_pagamento: new Date() },
    });
    const [recebedor, pagador] = await Promise.all([
      this.prisma.membro.findUnique({ where: { id: recebedorId } }),
      this.prisma.membro.findUnique({ where: { id: pagadorId } }),
    ]);
    if (recebedor && pagador) {
      await this.notificacoesService.create(
        recebedor.usuarioId,
        'pagamento_recebido',
        `${pagador.nome} marcou o pagamento de ${mes} como realizado. Confirme o recebimento.`,
      );
    }
    return { success: true };
  }

  async estornarLiquidacao(
    casaId: string,
    pagadorId: string,
    recebedorId: string,
    mes: string,
    usuarioId: string,
  ) {
    await this.casasService.ensureMembro(casaId, usuarioId);
    await this.prisma.rateio.updateMany({
      where: {
        membroId: pagadorId,
        status: { in: ['aguardando_confirmacao', 'confirmado'] },
        despesa: { casaId, mes_referencia: mes, quem_pagou: recebedorId },
      },
      data: { status: 'pendente', data_pagamento: null },
    });
    return { success: true };
  }

  private calcularMenorQuantidadePagamentos(
    pagadores: { membroId: string; valor: number }[],
    recebedores: { membroId: string; valor: number }[],
    membros: { id: string }[],
  ): { pagadorId: string; recebedorId: string; valor: number }[] {
    const pagamentos: {
      pagadorId: string;
      recebedorId: string;
      valor: number;
    }[] = [];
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
        pagamentos.push({
          pagadorId,
          recebedorId,
          valor: Math.round(valor * 100) / 100,
        });
      }

      deve[pagadorId] -= valor;
      recebe[recebedorId] -= valor;

      if (deve[pagadorId] < 0.01) i++;
      if (recebe[recebedorId] < 0.01) j++;
    }

    return pagamentos;
  }

  async getRateiosPorMembro(
    casaId: string,
    usuarioId: string,
    membroId?: string,
  ) {
    await this.casasService.ensureMembro(casaId, usuarioId);

    const membro = await this.prisma.membro.findFirst({
      where: { casaId, usuarioId },
      include: { rateios: { include: { despesa: true } } },
    });
    if (!membro) throw new NotFoundException("Membro não encontrado");

    const rateios =
      membroId && membroId !== membro.id
        ? await this.prisma.rateio.findMany({
            where: { membroId },
            include: { despesa: true, membro: true },
          })
        : membro.rateios;

    return rateios.filter((r) => r.despesa.casaId === casaId);
  }
}
