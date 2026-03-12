"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Home,
  Receipt,
  Users,
  Wallet,
  Bell,
  History,
  Settings,
  LogOut,
  CreditCard,
  Menu,
  X,
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/casas", label: "Minhas Casas", icon: Home },
  { href: "/dashboard/despesas", label: "Despesas", icon: Receipt },
  { href: "/dashboard/rateios", label: "Rateios", icon: Users },
  { href: "/dashboard/parcelas", label: "Parcelas", icon: CreditCard },
  { href: "/dashboard/contas", label: "Minhas Contas", icon: Wallet },
  { href: "/dashboard/notificacoes", label: "Notificações", icon: Bell },
  { href: "/dashboard/historico", label: "Histórico", icon: History },
  { href: "/dashboard/configuracoes", label: "Configurações", icon: Settings },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { usuario, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [menuAberto, setMenuAberto] = useState(false);

  const { data: notifData } = useQuery({
    queryKey: ["notificacoes-count"],
    queryFn: () => api<{ total: number }>("/notificacoes?lido=false&page=1"),
    enabled: !!usuario,
    refetchInterval: 30000,
    select: (r) => r.total,
  });
  const naoLidas = (notifData as unknown as number) ?? 0;

  useEffect(() => {
    if (!isLoading && !usuario) {
      router.push("/login");
    }
  }, [usuario, isLoading, router]);

  // Fecha o menu ao navegar
  useEffect(() => {
    setMenuAberto(false);
  }, [pathname]);

  if (isLoading || !usuario) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar — visível apenas em desktop */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col">
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-emerald-700">Pagaê</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {usuario.nome || usuario.email}
          </p>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const isNotif = item.href === "/dashboard/notificacoes";
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="flex-1">{item.label}</span>
                {isNotif && naoLidas > 0 && (
                  <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">
                    {naoLidas > 99 ? "99+" : naoLidas}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t">
          <Button
            variant="ghost"
            className="w-full justify-start"
            onClick={logout}
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <main
        className={`flex-1 overflow-auto p-4 md:p-8 pb-24 md:pb-8 transition-[filter] duration-200 ${menuAberto ? "blur-sm pointer-events-none" : ""}`}
      >
        {children}
      </main>

      {/* FAB menu mobile — visível apenas em mobile */}
      <div className="md:hidden">
        {/* Overlay escuro */}
        {menuAberto && (
          <div
            className="fixed inset-0 z-40 bg-black/60"
            onClick={() => setMenuAberto(false)}
          />
        )}

        {/* Container do menu */}
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
          {/* Retângulo com itens expandidos */}
          {menuAberto && (
            <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden w-56">
              {/* Itens de navegação */}
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(item.href));
                const isNotif = item.href === "/dashboard/notificacoes";
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-4 px-5 py-4 w-full transition-colors ${
                      isActive
                        ? "bg-emerald-600 text-white"
                        : "text-slate-700 hover:bg-emerald-50"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="text-sm font-medium flex-1">{item.label}</span>
                    {isNotif && naoLidas > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center">
                        {naoLidas > 99 ? "99+" : naoLidas}
                      </span>
                    )}
                  </Link>
                );
              })}
              {/* Separador + Sair */}
              <div className="border-t border-slate-100">
                <button
                  onClick={() => {
                    logout();
                    setMenuAberto(false);
                  }}
                  className="flex items-center gap-4 px-5 py-4 w-full text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span className="text-sm font-medium">Sair</span>
                </button>
              </div>
            </div>
          )}

          {/* Botão principal */}
          <button
            onClick={() => setMenuAberto((v) => !v)}
            className="relative w-14 h-14 rounded-full bg-emerald-600 text-white shadow-xl flex items-center justify-center hover:bg-emerald-700 transition-all self-end"
            aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
          >
            {menuAberto ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
            {!menuAberto && naoLidas > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-xs font-bold flex items-center justify-center border-2 border-white">
                {naoLidas > 99 ? "99+" : naoLidas}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
