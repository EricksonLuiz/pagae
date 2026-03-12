import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from '../usuarios/usuarios.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private usuariosService: UsuariosService,
    private jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const usuario = await this.usuariosService.findByEmail(dto.email);
    if (!usuario) {
      throw new UnauthorizedException('Email ou senha inválidos');
    }
    const senhaValida = await bcrypt.compare(dto.senha, usuario.senha);
    if (!senhaValida) {
      throw new UnauthorizedException('Email ou senha inválidos');
    }
    return this.generateToken(usuario);
  }

  async register(dto: RegisterDto) {
    const usuario = await this.usuariosService.create(dto);
    return this.generateToken(usuario);
  }

  async validateUser(userId: string) {
    return this.usuariosService.findById(userId);
  }

  private generateToken(usuario: { id: string; email: string; nome?: string; chave_pix?: string | null }) {
    const payload = { sub: usuario.id, email: usuario.email };
    return {
      access_token: this.jwtService.sign(payload),
      usuario: {
        id: usuario.id,
        email: usuario.email,
        nome: usuario.nome || '',
        chave_pix: usuario.chave_pix ?? null,
      },
    };
  }
}
