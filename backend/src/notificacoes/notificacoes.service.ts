import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class NotificacoesService {
  constructor(private prisma: PrismaService) {}

  async create(usuarioId: string, tipo: string, mensagem: string) {
    return this.prisma.notificacao.create({
      data: { usuarioId, tipo, mensagem },
    });
  }

  async findAll(usuarioId: string, lido?: boolean, page = 1, limit = 40) {
    const where: { usuarioId: string; lido?: boolean } = { usuarioId };
    if (lido !== undefined) where.lido = lido;

    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.notificacao.findMany({
        where,
        orderBy: { criado_em: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.notificacao.count({ where }),
    ]);

    return {
      data,
      total,
      page,
      totalPaginas: Math.ceil(total / limit),
    };
  }

  async marcarComoLida(id: string, usuarioId: string) {
    return this.prisma.notificacao.updateMany({
      where: { id, usuarioId },
      data: { lido: true },
    });
  }

  async marcarTodasComoLidas(usuarioId: string) {
    return this.prisma.notificacao.updateMany({
      where: { usuarioId },
      data: { lido: true },
    });
  }
}
