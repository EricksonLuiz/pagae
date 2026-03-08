import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UsuariosService } from './usuarios.service';

@Controller('usuarios')
@UseGuards(JwtAuthGuard)
export class UsuariosController {
  constructor(private usuariosService: UsuariosService) {}

  @Get('me')
  async me(@CurrentUser() user: { id: string }) {
    return this.usuariosService.findById(user.id);
  }

  @Get('me/casas')
  async minhasCasas(@CurrentUser() user: { id: string }) {
    return this.usuariosService.getMembros(user.id);
  }
}
