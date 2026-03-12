"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Bell,
  BellOff,
  Check,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface Notificacao {
  id: string;
  tipo: string;
  mensagem: string;
  lido: boolean;
  criado_em: string;
}

interface ApiResponse {
  data: Notificacao[];
  total: number;
  page: number;
  totalPaginas: number;
}

type Aba = "nao_lidas" | "lidas";

const TIPO_CONFIG: Record<string, { label: string; color: string }> = {
  novo_rateio: {
    label: "Novo rateio",
    color: "bg-emerald-100 text-emerald-700",
  },
  pagamento: { label: "Pagamento", color: "bg-blue-100 text-blue-700" },
  confirmacao: { label: "Confirmação", color: "bg-violet-100 text-violet-700" },
};

function formatDate(d: string) {
  return new Date(d).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificacoesPage() {
  const queryClient = useQueryClient();
  const [aba, setAba] = useState<Aba>("nao_lidas");
  const [pagina, setPagina] = useState(1);

  const lido = aba === "lidas";

  const { data, isLoading } = useQuery({
    queryKey: ["notificacoes", lido, pagina],
    queryFn: () =>
      api<ApiResponse>(`/notificacoes?lido=${lido}&page=${pagina}`),
  });

  // Contagem de não lidas para o badge da aba
  const { data: countNaoLidas } = useQuery({
    queryKey: ["notificacoes-count"],
    queryFn: () => api<ApiResponse>("/notificacoes?lido=false&page=1"),
    select: (r) => r.total,
  });

  const marcarLidaMutation = useMutation({
    mutationFn: (id: string) =>
      api(`/notificacoes/${id}/lido`, { method: "PUT" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificacoes"] });
      queryClient.invalidateQueries({ queryKey: ["notificacoes-count"] });
    },
  });

  const marcarTodasMutation = useMutation({
    mutationFn: () => api("/notificacoes/marcar-todas", { method: "PUT" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notificacoes"] });
      queryClient.invalidateQueries({ queryKey: ["notificacoes-count"] });
    },
  });

  function trocarAba(novaAba: Aba) {
    setAba(novaAba);
    setPagina(1);
  }

  const notificacoes = data?.data ?? [];
  const totalPaginas = data?.totalPaginas ?? 1;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col items-center sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold text-slate-800">Notificações</h1>
          <p className="text-muted-foreground mt-1">
            Rateios, pagamentos e lembretes
          </p>
        </div>
        {aba === "nao_lidas" && (countNaoLidas ?? 0) > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="gap-2 mt-4 sm:mt-0"
            onClick={() => marcarTodasMutation.mutate()}
            disabled={marcarTodasMutation.isPending}
          >
            <CheckCheck className="h-4 w-4" />
            Marcar todas como lidas
          </Button>
        )}
      </div>

      {/* Abas */}
      <div className="flex rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm w-fit">
        <button
          type="button"
          onClick={() => trocarAba("nao_lidas")}
          className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-colors ${
            aba === "nao_lidas"
              ? "bg-white text-slate-800 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Bell className="h-4 w-4" />
          Não lidas
          {(countNaoLidas ?? 0) > 0 && (
            <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs bg-emerald-600 text-white font-semibold min-w-[20px] text-center">
              {countNaoLidas}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => trocarAba("lidas")}
          className={`flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-colors ${
            aba === "lidas"
              ? "bg-white text-slate-800 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <BellOff className="h-4 w-4" />
          Lidas
        </button>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {isLoading && (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Carregando...
            </CardContent>
          </Card>
        )}

        {!isLoading && notificacoes.length === 0 && (
          <Card className="border-dashed border-slate-200">
            <CardContent className="py-14 flex flex-col items-center gap-3 text-center">
              {aba === "nao_lidas" ? (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center">
                    <Check className="h-6 w-6 text-emerald-500" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-700">Tudo em dia!</p>
                    <p className="text-sm text-muted-foreground mt-0.5">
                      Nenhuma notificação não lida.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center">
                    <BellOff className="h-6 w-6 text-slate-400" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Nenhuma notificação lida ainda.
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {notificacoes.map((n) => {
          const tipoCfg = TIPO_CONFIG[n.tipo] ?? {
            label: n.tipo,
            color: "bg-slate-100 text-slate-600",
          };
          return (
            <Card
              key={n.id}
              className={`border-slate-200 transition-opacity ${
                n.lido ? "opacity-60" : "shadow-sm"
              }`}
            >
              <CardContent className="py-4 px-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      {!n.lido && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      )}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase tracking-wide ${tipoCfg.color}`}
                      >
                        {tipoCfg.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatDate(n.criado_em)}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {n.mensagem}
                    </p>
                  </div>
                  {!n.lido && (
                    <button
                      type="button"
                      onClick={() => marcarLidaMutation.mutate(n.id)}
                      disabled={marcarLidaMutation.isPending}
                      className="shrink-0 inline-flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 transition-colors text-slate-500 font-medium"
                      title="Marcar como lida"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Marcar como lida
                    </button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Paginação */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => setPagina((p) => Math.max(1, p - 1))}
            disabled={pagina <= 1}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronLeft className="h-4 w-4 text-slate-600" />
          </button>
          <span className="text-sm font-medium text-slate-700 px-2">
            Página {pagina} de {totalPaginas}
          </span>
          <button
            type="button"
            onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
            disabled={pagina >= totalPaginas}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          >
            <ChevronRight className="h-4 w-4 text-slate-600" />
          </button>
        </div>
      )}
    </div>
  );
}
