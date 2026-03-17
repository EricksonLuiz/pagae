import {
  Injectable,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CasasService } from "../casas/casas.service";
import { NotificacoesService } from "../notificacoes/notificacoes.service";
import { CreateDespesaDto } from "./dto/create-despesa.dto";
import { UpdateDespesaDto } from "./dto/update-despesa.dto";

@Injectable()
export class DespesasService {
  constructor(
    private prisma: PrismaService,
    private casasService: CasasService,
    private notificacoesService: NotificacoesService,
  ) {}

  async create(casaId: string, usuarioId: string, dto: CreateDespesaDto) {
    const membro = await this.casasService.ensureMembro(casaId, usuarioId);
    const isAdmin = membro.role === "admin";
    const mesFechado = await this.casasService.isMesFechado(
      casaId,
      dto.mes_referencia,
    );
    if (mesFechado && !isAdmin) {
      throw new ForbiddenException(
        "Este mês está fechado. Apenas administradores podem adicionar despesas.",
      );
    }

    const membrosAtivos = await this.prisma.membro.findMany({
      where: { casaId, ativo: true },
    });
    if (membrosAtivos.length === 0)
      throw new ForbiddenException("Não há membros ativos na casa");

    const valorPorPessoa = dto.quantidade_parcelas
      ? dto.valor / dto.quantidade_parcelas / membrosAtivos.length
      : dto.valor / membrosAtivos.length;

    if (dto.quantidade_parcelas && dto.quantidade_parcelas >= 2) {
      return this.criarDespesaParcelada(
        casaId,
        dto,
        membrosAtivos,
        valorPorPessoa,
        usuarioId,
      );
    }

    const despesa = await this.prisma.despesa.create({
      data: {
        casaId,
        descricao: dto.descricao,
        valor: dto.valor,
        categoria: dto.categoria,
        data_vencimento: dto.data_vencimento
          ? new Date(dto.data_vencimento)
          : null,
        quem_pagou: dto.quem_pagou,
        mes_referencia: dto.mes_referencia,
        status: "ativa",
        despesa_recorrente_id: dto.despesa_recorrente_id,
        rateios: {
          create: membrosAtivos.map((m) => ({
            membroId: m.id,
            valor: Math.round(valorPorPessoa * 100) / 100,
            status: m.id === dto.quem_pagou ? "confirmado" : "pendente",
          })),
        },
      },
      include: {
        rateios: { include: { membro: true } },
      },
    });

    await this.notificarNovoRateio(despesa, usuarioId);
    return despesa;
  }

  private async criarDespesaParcelada(
    casaId: string,
    dto: CreateDespesaDto,
    membrosAtivos: { id: string }[],
    valorParcelaPorPessoa: number,
    usuarioId: string,
  ) {
    const [ano, mes] = dto.mes_referencia.split("-").map(Number);
    const valorParcela = dto.valor / dto.quantidade_parcelas!;

    const despesaPai = await this.prisma.despesa.create({
      data: {
        casaId,
        descricao: dto.descricao,
        valor: dto.valor,
        categoria: dto.categoria,
        data_vencimento: dto.data_vencimento
          ? new Date(dto.data_vencimento)
          : null,
        quem_pagou: dto.quem_pagou,
        mes_referencia: dto.mes_referencia,
        status: "parcelada",
        quantidade_parcelas: dto.quantidade_parcelas,
      },
      include: { rateios: true },
    });

    const parcelas = [];
    for (let i = 0; i < dto.quantidade_parcelas!; i++) {
      let m = mes + i;
      let a = ano;
      while (m > 12) {
        m -= 12;
        a++;
      }
      const mesRef = `${a}-${String(m).padStart(2, "0")}`;
      parcelas.push({
        despesaPaiId: despesaPai.id,
        numero: i + 1,
        valor: valorParcela,
        mes_referencia: mesRef,
        status: i === 0 ? "ativa" : "pendente",
      });
    }

    await this.prisma.parcela.createMany({ data: parcelas });

    await this.prisma.rateio.createMany({
      data: membrosAtivos.map((m) => ({
        despesaId: despesaPai.id,
        membroId: m.id,
        valor: Math.round(valorParcelaPorPessoa * 100) / 100,
        status: m.id === dto.quem_pagou ? "confirmado" : "pendente",
      })),
    });

    const despesaComRateios = await this.prisma.despesa.findUnique({
      where: { id: despesaPai.id },
      include: { rateios: { include: { membro: true } }, parcelas: true },
    });

    await this.notificarNovoRateio(despesaComRateios!, usuarioId);
    return despesaComRateios;
  }

  private async notificarNovoRateio(
    despesa: {
      descricao?: string;
      rateios: { membro: { usuarioId: string } }[];
    },
    excluirUsuarioId: string,
  ) {
    const usuariosNotificar = despesa.rateios
      .map((r) => r.membro.usuarioId)
      .filter((id) => id !== excluirUsuarioId);
    for (const uid of usuariosNotificar) {
      await this.notificacoesService.create(
        uid,
        "novo_rateio",
        `Nova despesa para rateio: ${despesa.descricao || "Despesa"}`,
      );
    }
  }

  async findAll(casaId: string, usuarioId: string, mesReferencia?: string) {
    await this.casasService.ensureMembro(casaId, usuarioId);
    const where: { casaId: string; mes_referencia?: string } = { casaId };
    if (mesReferencia) where.mes_referencia = mesReferencia;

    return this.prisma.despesa.findMany({
      where,
      include: {
        rateios: { include: { membro: { include: { usuario: true } } } },
        parcelas: true,
      },
      orderBy: { criado_em: "desc" },
    });
  }

  async findOne(id: string, usuarioId: string) {
    const despesa = await this.prisma.despesa.findUnique({
      where: { id },
      include: {
        rateios: { include: { membro: { include: { usuario: true } } } },
        parcelas: true,
        casa: true,
      },
    });
    if (!despesa) throw new NotFoundException("Despesa não encontrada");
    await this.casasService.ensureMembro(despesa.casaId, usuarioId);
    return despesa;
  }

  async update(id: string, usuarioId: string, dto: UpdateDespesaDto) {
    const despesa = await this.findOne(id, usuarioId);
    const membro = await this.casasService.ensureMembro(
      despesa.casaId,
      usuarioId,
    );
    if (membro.role !== "admin") {
      throw new ForbiddenException(
        "Apenas administradores podem editar despesas.",
      );
    }

    return this.prisma.despesa.update({
      where: { id },
      data: {
        ...dto,
        data_vencimento: dto.data_vencimento
          ? new Date(dto.data_vencimento)
          : undefined,
      },
      include: {
        rateios: { include: { membro: true } },
        parcelas: true,
      },
    });
  }

  async remove(id: string, usuarioId: string) {
    const despesa = await this.findOne(id, usuarioId);
    const membro = await this.casasService.ensureMembro(
      despesa.casaId,
      usuarioId,
    );
    if (membro.role !== "admin") {
      throw new ForbiddenException(
        "Apenas administradores podem remover despesas.",
      );
    }
    return this.prisma.despesa.delete({ where: { id } });
  }
}
