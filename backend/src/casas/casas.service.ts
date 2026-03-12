import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  ConflictException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCasaDto } from "./dto/create-casa.dto";
import { UpdateCasaDto } from "./dto/update-casa.dto";
import { AddMembroDto } from "./dto/add-membro.dto";
import { UpdateMembroDto } from "./dto/update-membro.dto";

@Injectable()
export class CasasService {
  constructor(private prisma: PrismaService) {}

  async create(usuarioId: string, dto: CreateCasaDto) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { nome: true, chave_pix: true },
    });

    const casa = await this.prisma.casa.create({
      data: {
        nome: dto.nome,
        descricao: dto.descricao,
        membros: {
          create: {
            usuarioId,
            nome: dto.nomeAdmin || usuario?.nome || "Admin",
            chave_pix: usuario?.chave_pix,
            role: "admin",
          },
        },
      },
      include: { membros: { include: { usuario: true } } },
    });
    return casa;
  }

  async findAll(usuarioId: string) {
    return this.prisma.casa.findMany({
      where: {
        membros: {
          some: { usuarioId, ativo: true },
        },
      },
      include: {
        membros: {
          where: { ativo: true },
          include: {
            usuario: { select: { id: true, nome: true, email: true } },
          },
        },
      },
    });
  }

  async findOne(id: string, usuarioId: string) {
    await this.ensureMembro(id, usuarioId);
    return this.prisma.casa.findUnique({
      where: { id },
      include: {
        membros: {
          where: { ativo: true },
          include: {
            usuario: { select: { id: true, nome: true, email: true } },
          },
        },
      },
    });
  }

  async update(id: string, usuarioId: string, dto: UpdateCasaDto) {
    await this.ensureAdmin(id, usuarioId);
    return this.prisma.casa.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string, usuarioId: string) {
    await this.ensureAdmin(id, usuarioId);
    return this.prisma.casa.delete({ where: { id } });
  }

  async addMembro(casaId: string, usuarioId: string, dto: AddMembroDto) {
    await this.ensureAdmin(casaId, usuarioId);
    const usuario = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });
    if (!usuario) throw new NotFoundException("Usuário não encontrado");
    const existente = await this.prisma.membro.findFirst({
      where: { casaId, usuarioId: usuario.id },
    });
    if (existente) {
      if (existente.ativo) throw new ConflictException("Usuário já é membro");
      return this.prisma.membro.update({
        where: { id: existente.id },
        data: {
          ativo: true,
          role: dto.role || "membro",
          nome: dto.nome || usuario.nome,
          chave_pix: usuario.chave_pix,
        },
      });
    }
    return this.prisma.membro.create({
      data: {
        casaId,
        usuarioId: usuario.id,
        nome: dto.nome || usuario.nome,
        chave_pix: usuario.chave_pix,
        role: dto.role || "membro",
      },
    });
  }

  async updateMembro(
    casaId: string,
    membroId: string,
    usuarioId: string,
    dto: UpdateMembroDto,
  ) {
    await this.ensureAdmin(casaId, usuarioId);
    return this.prisma.membro.update({
      where: { id: membroId, casaId },
      data: dto,
    });
  }

  async removeMembro(casaId: string, membroId: string, usuarioId: string) {
    await this.ensureAdmin(casaId, usuarioId);
    return this.prisma.membro.update({
      where: { id: membroId, casaId },
      data: { ativo: false },
    });
  }

  async ensureMembro(casaId: string, usuarioId: string) {
    const membro = await this.prisma.membro.findFirst({
      where: { casaId, usuarioId, ativo: true },
    });
    if (!membro) throw new ForbiddenException("Você não é membro desta casa");
    return membro;
  }

  async ensureAdmin(casaId: string, usuarioId: string) {
    const membro = await this.ensureMembro(casaId, usuarioId);
    if (membro.role !== "admin")
      throw new ForbiddenException(
        "Apenas administradores podem realizar esta ação",
      );
    return membro;
  }

  async fecharMes(casaId: string, usuarioId: string, mesReferencia: string) {
    await this.ensureAdmin(casaId, usuarioId);
    return this.prisma.mesFechado.upsert({
      where: {
        casaId_mes_referencia: { casaId, mes_referencia: mesReferencia },
      },
      create: { casaId, mes_referencia: mesReferencia },
      update: {},
    });
  }

  async isMesFechado(casaId: string, mesReferencia: string): Promise<boolean> {
    const m = await this.prisma.mesFechado.findUnique({
      where: {
        casaId_mes_referencia: { casaId, mes_referencia: mesReferencia },
      },
    });
    return !!m;
  }
}
