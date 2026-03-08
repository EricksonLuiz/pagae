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

  async findAll(usuarioId: string, lido?: boolean) {
    const where: { usuarioId: string; lido?: boolean } = { usuarioId };
    if (lido !== undefined) where.lido = lido;

    return this.prisma.notificacao.findMany({
      where,
      orderBy: { criado_em: 'desc' },
      take: 50,
    });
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
