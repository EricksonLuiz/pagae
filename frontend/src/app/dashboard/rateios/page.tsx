"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Marco",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function formatarMes(ym: string) {
  const [ano, mes] = ym.split("-");
  return `${MESES_PT[Number(mes) - 1]} ${ano}`;
}

function somarMes(ym: string, delta: number) {
  const [ano, mes] = ym.split("-").map(Number);
  const d = new Date(ano, mes - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

interface Membro {
  id: string;
  nome: string;
  casaId: string;
  usuarioId: string;
  chave_pix?: string | null;
  role: string;
  ativo: boolean;
}

interface Pagamento {
  pagador: Membro;
  recebedor: Membro;
  valor: number;
  status: "pendente" | "aguardando_confirmacao" | "confirmado";
}

interface Liquidacao {
  pagamentos: Pagamento[];
  saldos: { membro: Membro; saldo: number }[];
}

interface Casa {
  id: string;
  nome: string;
}

const STATUS_CONFIG = {
  pendente: {
    label: "Pendente",
    class: "bg-amber-100 text-amber-800 border border-amber-200",
  },
  aguardando_confirmacao: {
    label: "Aguardando confirmacao",
    class: "bg-blue-100 text-blue-800 border border-blue-200",
  },
  confirmado: {
    label: "Confirmado",
    class: "bg-emerald-100 text-emerald-800 border border-emerald-200",
  },
};

function StatusBadge({ status }: { status: Pagamento["status"] }) {
  const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.pendente;
  return (
    <span
      className={`text-xs px-2 py-0.5 rounded-full font-medium ${cfg.class}`}
    >
      {cfg.label}
    </span>
  );
}

function CopyPixButton({ chave_pix }: { chave_pix: string }) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(chave_pix);
      setCopied(true);
      toast({
        variant: "success",
        title: "PIX copiado!",
        description: chave_pix,
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        variant: "destructive",
        title: "Erro ao copiar",
        description: "Nao foi possivel copiar a chave PIX.",
      });
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 transition-colors text-slate-700 font-mono max-w-[180px] truncate"
      title={`Copiar chave PIX: ${chave_pix}`}
    >
      {copied ? (
        <Check className="h-3 w-3 text-emerald-600 shrink-0" />
      ) : (
        <Copy className="h-3 w-3 shrink-0" />
      )}
      <span className="truncate">{chave_pix}</span>
    </button>
  );
}

export default function RateiosPage() {
  const mesAtual = new Date().toISOString().slice(0, 7);
  const [casaId, setCasaId] = useState("");
  const [mesSelecionado, setMesSelecionado] = useState(mesAtual);
  const queryClient = useQueryClient();
  const { usuario } = useAuth();
  const { toast } = useToast();

  const { data: casas } = useQuery({
    queryKey: ["casas"],
    queryFn: () => api<Casa[]>("/casas"),
  });

  const casaSelecionada = casaId || casas?.[0]?.id;

  const { data: liquidacao, isLoading } = useQuery({
    queryKey: ["liquidacao", casaSelecionada, mesSelecionado],
    queryFn: () =>
      api<Liquidacao>(
        `/casas/${casaSelecionada}/liquidacao?mes=${mesSelecionado}`,
      ),
    enabled: !!casaSelecionada,
  });

  const pagarMutation = useMutation({
    mutationFn: ({
      pagadorId,
      recebedorId,
    }: {
      pagadorId: string;
      recebedorId: string;
    }) =>
      api(`/casas/${casaSelecionada}/liquidacao/pagar`, {
        method: "PUT",
        body: JSON.stringify({ pagadorId, recebedorId, mes: mesSelecionado }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["liquidacao", casaSelecionada, mesSelecionado],
      });
      toast({
        variant: "success",
        title: "Pagamento registrado!",
        description: "O recebedor sera notificado para confirmar.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Nao foi possivel registrar o pagamento.",
      });
    },
  });

  const estornarMutation = useMutation({
    mutationFn: ({
      pagadorId,
      recebedorId,
    }: {
      pagadorId: string;
      recebedorId: string;
    }) =>
      api(`/casas/${casaSelecionada}/liquidacao/estornar`, {
        method: "PUT",
        body: JSON.stringify({ pagadorId, recebedorId, mes: mesSelecionado }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["liquidacao", casaSelecionada, mesSelecionado],
      });
      toast({
        variant: "success",
        title: "Pagamento revertido",
        description: "O pagamento voltou para pendente.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Erro",
        description: "Nao foi possivel reverter o pagamento.",
      });
    },
  });

  const isPending = pagarMutation.isPending || estornarMutation.isPending;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Cabecalho */}
      <div className="flex flex-col items-center sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold text-slate-800">
            Rateios e Liquidacao
          </h1>
          <p className="text-muted-foreground mt-1">
            Quem deve pagar quem este mes
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setMesSelecionado((m) => somarMes(m, -1))}
            className="px-3 py-2 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-slate-500"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="px-4 py-2 text-sm font-semibold text-slate-700 min-w-[140px] text-center border-x border-slate-200">
            {formatarMes(mesSelecionado)}
          </span>
          <button
            type="button"
            onClick={() => setMesSelecionado((m) => somarMes(m, 1))}
            disabled={mesSelecionado >= mesAtual}
            className="px-3 py-2 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-slate-500 disabled:opacity-30 disabled:cursor-not-allowed"
            aria-label="Proximo mes"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Seletor de casa */}
      {casas && casas.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {casas.map((c) => (
            <Button
              key={c.id}
              variant={casaSelecionada === c.id ? "default" : "outline"}
              size="sm"
              onClick={() => setCasaId(c.id)}
            >
              {c.nome}
            </Button>
          ))}
        </div>
      )}

      {/* Pagamentos */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">
            Pagamentos necessarios
          </h2>
          <p className="text-sm text-muted-foreground">
            Menor quantidade de transferencias para liquidar as dividas
          </p>
        </div>

        {isLoading && (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Carregando...
            </CardContent>
          </Card>
        )}

        {!isLoading &&
          (!liquidacao?.pagamentos || liquidacao.pagamentos.length === 0) && (
            <Card>
              <CardContent className="py-10 text-center text-muted-foreground">
                Nenhum pagamento pendente neste mes. Tudo certo!
              </CardContent>
            </Card>
          )}

        {liquidacao?.pagamentos?.map((p, i) => {
          const isPagador = p.pagador.usuarioId === usuario?.id;
          const isRecebedor = p.recebedor.usuarioId === usuario?.id;

          return (
            <Card
              key={i}
              className={p.status === "confirmado" ? "opacity-70" : ""}
            >
              <CardContent className="pt-5 pb-5">
                {/* Mobile: coluna centralizada | Desktop: linha lado a lado */}
                <div className="flex flex-col items-center gap-3 text-center sm:flex-row sm:items-center sm:text-left sm:gap-4">
                  {/* Lado esquerdo: Pagador -> valor -> Recebedor */}
                  <div className="flex flex-col items-center gap-3 sm:flex-row sm:flex-1 sm:items-center sm:gap-3">
                    {/* Pagador */}
                    <div className="text-center sm:text-left">
                      <p className="text-sm font-semibold text-slate-800">
                        {p.pagador.nome}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isPagador ? "você" : "pagador"}
                      </p>
                    </div>

                    {/* Seta + Valor */}
                    <div className="flex flex-col items-center gap-0.5 sm:flex-1">
                      <div className="sm:hidden">
                        <ArrowRight className="h-4 w-4 text-slate-400 rotate-90" />
                      </div>
                      <div className="hidden sm:flex items-center gap-1 w-full">
                        <div className="h-px bg-slate-300 flex-1" />
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                        <div className="h-px bg-slate-300 flex-1" />
                      </div>
                      <span className="text-base font-bold text-slate-800">
                        R$ {p.valor.toFixed(2)}
                      </span>
                    </div>

                    {/* Recebedor */}
                    <div className="text-center sm:text-right">
                      <p className="text-sm font-semibold text-slate-800">
                        {p.recebedor.nome}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {isRecebedor ? "você" : "recebedor"}
                      </p>
                      {isPagador && p.recebedor.chave_pix && (
                        <div className="mt-2 flex justify-center sm:justify-end">
                          <CopyPixButton chave_pix={p.recebedor.chave_pix} />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Lado direito: Status + Ações */}
                  <div className="flex flex-col items-center gap-2 sm:items-end sm:shrink-0">
                    <StatusBadge status={p.status} />

                    {isPagador && p.status === "pendente" && (
                      <Button
                        size="sm"
                        variant="default"
                        className="w-full sm:w-auto"
                        disabled={isPending}
                        onClick={() =>
                          pagarMutation.mutate({
                            pagadorId: p.pagador.id,
                            recebedorId: p.recebedor.id,
                          })
                        }
                      >
                        Marcar como pago
                      </Button>
                    )}

                    {(isPagador || isRecebedor) && p.status !== "pendente" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                        disabled={isPending}
                        onClick={() =>
                          estornarMutation.mutate({
                            pagadorId: p.pagador.id,
                            recebedorId: p.recebedor.id,
                          })
                        }
                      >
                        Reverter
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Saldos */}
      <Card>
        <CardHeader>
          <CardTitle>Saldos do mes</CardTitle>
          <CardDescription>
            Saldo de cada membro (positivo = recebe, negativo = deve pagar)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {liquidacao?.saldos && liquidacao.saldos.length > 0 ? (
            <ul className="space-y-2">
              {liquidacao.saldos.map((s, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between py-1.5 border-b last:border-0"
                >
                  <span className="text-sm font-medium text-slate-700">
                    {s.membro?.nome}
                  </span>
                  <span
                    className={`text-sm font-semibold ${
                      s.saldo >= 0 ? "text-emerald-600" : "text-destructive"
                    }`}
                  >
                    {s.saldo >= 0 ? "+" : ""}R$ {s.saldo?.toFixed(2)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-center py-4">
              Sem dados de saldo para este mes.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
