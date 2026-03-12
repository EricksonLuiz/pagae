import { Injectable, ConflictException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from '../auth/dto/register.dto';

export interface UpdateMeDto {
  nome?: string;
  chave_pix?: string | null;
  senha_atual?: string;
  nova_senha?: string;
}

@Injectable()
export class UsuariosService {
  constructor(private prisma: PrismaService) {}

  async create(dto: RegisterDto) {
    const existente = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });
    if (existente) {
      throw new ConflictException('Email já cadastrado');
    }
    const senhaHash = await bcrypt.hash(dto.senha, 10);
    const usuario = await this.prisma.usuario.create({
      data: {
        nome: dto.nome,
        email: dto.email,
        senha: senhaHash,
        chave_pix: dto.chave_pix,
      },
    });
    return { ...usuario, senha: undefined };
  }

  async findByEmail(email: string) {
    return this.prisma.usuario.findUnique({
      where: { email },
    });
  }

  async findById(id: string) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id },
      select: {
        id: true,
        nome: true,
        email: true,
        chave_pix: true,
        criado_em: true,
      },
    });
    return usuario;
  }

  async getMembros(usuarioId: string) {
    return this.prisma.membro.findMany({
      where: { usuarioId },
      include: {
        casa: true,
      },
    });
  }

  async updateMe(usuarioId: string, dto: UpdateMeDto) {
    const data: Record<string, unknown> = {};
    if (dto.nome !== undefined) data.nome = dto.nome;
    if (dto.chave_pix !== undefined) data.chave_pix = dto.chave_pix;
    if (dto.nova_senha) {
      if (!dto.senha_atual) {
        throw new BadRequestException('Informe a senha atual para alterá-la');
      }
      const usuario = await this.prisma.usuario.findUnique({ where: { id: usuarioId } });
      const senhaValida = await bcrypt.compare(dto.senha_atual, usuario!.senha);
      if (!senhaValida) {
        throw new UnauthorizedException('Senha atual incorreta');
      }
      data.senha = await bcrypt.hash(dto.nova_senha, 10);
    }
    const usuario = await this.prisma.usuario.update({
      where: { id: usuarioId },
      data,
      select: { id: true, nome: true, email: true, chave_pix: true, criado_em: true },
    });
    // Atualizar chave_pix nos membros vinculados
    if (dto.chave_pix !== undefined) {
      await this.prisma.membro.updateMany({
        where: { usuarioId },
        data: { chave_pix: dto.chave_pix },
      });
    }
    return usuario;
  }
}
