import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { CasasModule } from './casas/casas.module';
import { DespesasModule } from './despesas/despesas.module';
import { RateiosModule } from './rateios/rateios.module';
import { ContasPessoaisModule } from './contas-pessoais/contas-pessoais.module';
import { NotificacoesModule } from './notificacoes/notificacoes.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ExportacaoModule } from './exportacao/exportacao.module';
import { PrismaModule } from './prisma/prisma.module';
import { CronModule } from './cron/cron.module';
import { DespesasRecorrentesModule } from './despesas-recorrentes/despesas-recorrentes.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    UsuariosModule,
    CasasModule,
    DespesasModule,
    RateiosModule,
    ContasPessoaisModule,
    NotificacoesModule,
    DashboardModule,
    ExportacaoModule,
    DespesasRecorrentesModule,
    CronModule,
  ],
})
export class AppModule {}
