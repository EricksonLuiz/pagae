import { Controller, Get, Param, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { CurrentUser } from "../auth/decorators/current-user.decorator";
import { DashboardService } from "./dashboard.service";

@Controller("dashboard")
@UseGuards(JwtAuthGuard)
export class DashboardController {
  constructor(private dashboardService: DashboardService) {}

  @Get("casa/:casaId")
  getDashboardCasa(
    @Param("casaId") casaId: string,
    @CurrentUser() user: { id: string },
    @Query("mes") mes?: string,
  ) {
    return this.dashboardService.getDashboardCasa(casaId, user.id, mes);
  }

  @Get("pessoal")
  getDashboardPessoal(
    @CurrentUser() user: { id: string },
    @Query("casaId") casaId?: string,
    @Query("mes") mes?: string,
  ) {
    return this.dashboardService.getDashboardPessoal(user.id, casaId, mes);
  }
}
