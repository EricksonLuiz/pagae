import { Controller, Get, Patch, Body, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { UsuariosService, UpdateMeDto } from './usuarios.service';

@Controller('usuarios')
@UseGuards(JwtAuthGuard)
export class UsuariosController {
  constructor(private usuariosService: UsuariosService) {}

  @Get('me')
  async me(@CurrentUser() user: { id: string }) {
    return this.usuariosService.findById(user.id);
  }

  @Patch('me')
  async updateMe(@CurrentUser() user: { id: string }, @Body() dto: UpdateMeDto) {
    return this.usuariosService.updateMe(user.id, dto);
  }

  @Get('me/casas')
  async minhasCasas(@CurrentUser() user: { id: string }) {
    return this.usuariosService.getMembros(user.id);
  }
}
