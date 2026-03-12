import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CasasService } from "../casas/casas.service";

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private casasService: CasasService,
  ) {}

  async getDashboardCasa(
    casaId: string,
    usuarioId: string,
    mesReferencia?: string,
  ) {
    await this.casasService.ensureMembro(casaId, usuarioId);

    const mes = mesReferencia || this.getMesAtual();
    const despesas = await this.prisma.despesa.findMany({
      where: { casaId, mes_referencia: mes },
      include: { rateios: true },
    });

    // Valor mensal = parcela do mês (valor / qtd_parcelas para parceladas, valor integral para simples)
    const totalGastoMes = despesas.reduce((s, d) => {
      const valorMensal = d.quantidade_parcelas
        ? d.valor / d.quantidade_parcelas
        : d.valor;
      return s + valorMensal;
    }, 0);

    // Valor total das compras cadastradas naquele mês (valor integral)
    const totalCompras = despesas.reduce((s, d) => s + d.valor, 0);
    const totalPago = despesas.reduce(
      (s, d) =>
        s +
        d.rateios
          .filter((r) => r.status === "confirmado")
          .reduce((sr, r) => sr + r.valor, 0),
      0,
    );
    const totalAberto = despesas.reduce(
      (s, d) =>
        s +
        d.rateios
          .filter((r) => r.status !== "confirmado")
          .reduce((sr, r) => sr + r.valor, 0),
      0,
    );

    const membrosCount = await this.prisma.membro.count({
      where: { casaId, ativo: true },
    });
    const valorMedioPorPessoa =
      membrosCount > 0 ? totalGastoMes / membrosCount : 0;

    const porCategoria = despesas.reduce(
      (acc, d) => {
        acc[d.categoria] = (acc[d.categoria] || 0) + d.valor;
        return acc;
      },
      {} as Record<string, number>,
    );

    const proximoMes = this.getProximoMes(mes);
    const despesasProximoMes = await this.prisma.despesa.findMany({
      where: { casaId, mes_referencia: proximoMes },
    });
    const previsaoProximoMes = despesasProximoMes.reduce(
      (s, d) => s + d.valor,
      0,
    );

    const contasProximasVencimento = await this.getContasProximasCasa(
      casaId,
      mes,
    );

    return {
      totalGastoMes: Math.round(totalGastoMes * 100) / 100,
      totalCompras: Math.round(totalCompras * 100) / 100,
      totalPago: Math.round(totalPago * 100) / 100,
      totalAberto: Math.round(totalAberto * 100) / 100,
      valorMedioPorPessoa: Math.round(valorMedioPorPessoa * 100) / 100,
      gastosPorCategoria: Object.entries(porCategoria).map(
        ([categoria, valor]) => ({
          categoria,
          valor: Math.round(valor * 100) / 100,
        }),
      ),
      contasProximasVencimento,
      previsaoProximoMes: Math.round(previsaoProximoMes * 100) / 100,
    };
  }

  async getDashboardPessoal(
    usuarioId: string,
    casaId?: string,
    mesReferencia?: string,
  ) {
    const membro = casaId
      ? await this.prisma.membro.findFirst({
          where: { casaId, usuarioId, ativo: true },
        })
      : await this.prisma.membro.findFirst({
          where: { usuarioId, ativo: true },
        });

    if (!membro) {
      return {
        deve: 0,
        temReceber: 0,
        rateiosPendentes: [],
        pagamentosRecentes: [],
      };
    }

    const casas = casaId
      ? [casaId]
      : (
          await this.prisma.membro.findMany({
            where: { usuarioId, ativo: true },
          })
        ).map((m) => m.casaId);

    let totalDeve = 0;
    let totalReceber = 0;
    const rateiosPendentes: unknown[] = [];
    const pagamentosRecentes: unknown[] = [];

    for (const cid of casas) {
      const despesas = await this.prisma.despesa.findMany({
        where: {
          casaId: cid,
          ...(mesReferencia ? { mes_referencia: mesReferencia } : {}),
        },
        include: { rateios: { include: { membro: true } } },
      });

      for (const despesa of despesas) {
        const meuRateio = despesa.rateios.find((r) => r.membroId === membro.id);
        if (!meuRateio) continue;

        if (
          meuRateio.status === "pendente" ||
          meuRateio.status === "aguardando_confirmacao"
        ) {
          totalDeve += meuRateio.valor;
          rateiosPendentes.push({
            ...meuRateio,
            despesa: { descricao: despesa.descricao, valor: despesa.valor },
          });
        } else if (meuRateio.status === "confirmado") {
          pagamentosRecentes.push({
            ...meuRateio,
            despesa: { descricao: despesa.descricao },
          });
        }

        if (despesa.quem_pagou === membro.id) {
          const receber = despesa.rateios
            .filter(
              (r) => r.membroId !== membro.id && r.status === "confirmado",
            )
            .reduce((s, r) => s + r.valor, 0);
          totalReceber += receber;
        }
      }
    }

    return {
      deve: Math.round(totalDeve * 100) / 100,
      temReceber: Math.round(totalReceber * 100) / 100,
      rateiosPendentes: rateiosPendentes.slice(0, 10),
      pagamentosRecentes: pagamentosRecentes.slice(0, 10),
    };
  }

  private getMesAtual(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  }

  private getProximoMes(mes: string): string {
    const [ano, m] = mes.split("-").map(Number);
    if (m === 12) return `${ano + 1}-01`;
    return `${ano}-${String(m + 1).padStart(2, "0")}`;
  }

  private async getContasProximasCasa(casaId: string, mes: string) {
    const despesas = await this.prisma.despesa.findMany({
      where: { casaId, mes_referencia: mes, data_vencimento: { not: null } },
    });
    const hoje = new Date();
    const em7Dias = new Date();
    em7Dias.setDate(em7Dias.getDate() + 7);
    return despesas.filter(
      (d) =>
        d.data_vencimento &&
        d.data_vencimento >= hoje &&
        d.data_vencimento <= em7Dias,
    );
  }
}
