import { Injectable, ForbiddenException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateContaPessoalDto } from "./dto/create-conta-pessoal.dto";
import { UpdateContaPessoalDto } from "./dto/update-conta-pessoal.dto";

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
        data_vencimento: dto.data_vencimento
          ? new Date(dto.data_vencimento)
          : null,
      },
    });
  }

  async findAll(usuarioId: string, mes?: string) {
    const contas = await this.prisma.contaPessoal.findMany({
      where: { usuarioId },
      orderBy: { criado_em: "desc" },
    });

    if (!mes) return contas;

    // Converte "YYYY-MM" em número sequencial de meses para comparação
    const toMesSeq = (ym: string) => {
      const [ano, m] = ym.split('-').map(Number);
      return ano * 12 + m - 1;
    };

    const mesReq = toMesSeq(mes);

    return contas
      .map((conta) => {
        const mesInicio = toMesSeq(conta.mes_referencia);
        const mesFim = mesInicio + conta.parcelas - 1;

        if (mesReq < mesInicio || mesReq > mesFim) return null;

        const parcelaAtual = mesReq - mesInicio + 1;
        return { ...conta, parcela_atual: parcelaAtual };
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);
  }

  async update(usuarioId: string, id: string, dto: UpdateContaPessoalDto) {
    const conta = await this.prisma.contaPessoal.findUnique({ where: { id } });
    if (!conta) throw new NotFoundException('Conta não encontrada');
    if (conta.usuarioId !== usuarioId) throw new ForbiddenException();

    const valorTotal = dto.valor_total ?? conta.valor_total;
    const parcelas = dto.parcelas ?? conta.parcelas;
    const valorParcela = Math.round((valorTotal / parcelas) * 100) / 100;

    return this.prisma.contaPessoal.update({
      where: { id },
      data: {
        ...(dto.descricao !== undefined && { descricao: dto.descricao }),
        ...(dto.valor_total !== undefined && { valor_total: dto.valor_total }),
        ...(dto.parcelas !== undefined && { parcelas: dto.parcelas }),
        valor_parcela: valorParcela,
        ...(dto.data_vencimento !== undefined && {
          data_vencimento: dto.data_vencimento ? new Date(dto.data_vencimento) : null,
        }),
      },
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
