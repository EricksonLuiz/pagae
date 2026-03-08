import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CasasService } from '../casas/casas.service';
import * as ExcelJS from 'exceljs';

@Injectable()
export class ExportacaoService {
  constructor(
    private prisma: PrismaService,
    private casasService: CasasService,
  ) {}

  async exportarCSV(casaId: string, usuarioId: string, mesReferencia?: string): Promise<string> {
    await this.casasService.ensureMembro(casaId, usuarioId);

    const despesas = await this.prisma.despesa.findMany({
      where: { casaId, ...(mesReferencia && { mes_referencia: mesReferencia }) },
      include: { rateios: { include: { membro: true } } },
      orderBy: { criado_em: 'desc' },
    });

    const linhas = ['Data,Descrição,Categoria,Valor,Quem Pagou,Mês'];
    for (const d of despesas) {
      linhas.push(
        `${d.criado_em.toISOString().split('T')[0]},${d.descricao},${d.categoria},${d.valor},${d.quem_pagou},${d.mes_referencia}`,
      );
    }
    return linhas.join('\n');
  }

  async exportarExcel(casaId: string, usuarioId: string, mesReferencia?: string): Promise<ExcelJS.Buffer> {
    await this.casasService.ensureMembro(casaId, usuarioId);

    const despesas = await this.prisma.despesa.findMany({
      where: { casaId, ...(mesReferencia && { mes_referencia: mesReferencia }) },
      include: { rateios: { include: { membro: true } } },
      orderBy: { criado_em: 'desc' },
    });

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Despesas');
    sheet.columns = [
      { header: 'Data', key: 'data', width: 12 },
      { header: 'Descrição', key: 'descricao', width: 30 },
      { header: 'Categoria', key: 'categoria', width: 15 },
      { header: 'Valor', key: 'valor', width: 12 },
      { header: 'Mês', key: 'mes', width: 10 },
    ];

    for (const d of despesas) {
      sheet.addRow({
        data: d.criado_em.toISOString().split('T')[0],
        descricao: d.descricao,
        categoria: d.categoria,
        valor: d.valor,
        mes: d.mes_referencia,
      });
    }

    return (await workbook.xlsx.writeBuffer()) as ExcelJS.Buffer;
  }
}
