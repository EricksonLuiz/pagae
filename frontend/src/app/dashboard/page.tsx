"use client";

import { Suspense, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSearchParams } from "next/navigation";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import {
  ChevronLeft,
  ChevronRight,
  Home,
  User,
  LayoutGrid,
  ArrowLeft,
} from "lucide-react";

ChartJS.register(ArcElement, Tooltip, Legend);

const MESES_PT = [
  "Janeiro",
  "Fevereiro",
  "Março",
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

type Aba = "residencia" | "pessoal" | "todos";

interface Casa {
  id: string;
  nome: string;
}
interface ContaPessoal {
  id: string;
  descricao: string;
  valor_total: number;
  valor_parcela: number;
  parcelas: number;
  parcela_atual: number;
  mes_referencia: string;
}

const ABA_CONFIG: Record<
  Aba,
  {
    label: string;
    icon: React.ReactNode;
    accentBg: string;
    accentText: string;
    borderActive: string;
    btnActive: string;
  }
> = {
  residencia: {
    label: "Residência",
    icon: <Home className="h-4 w-4" />,
    accentBg: "bg-emerald-50",
    accentText: "text-emerald-700",
    borderActive: "border-emerald-600",
    btnActive: "bg-emerald-600 text-black",
  },
  pessoal: {
    label: "Minhas Contas",
    icon: <User className="h-4 w-4" />,
    accentBg: "bg-emerald-50",
    accentText: "text-emerald-700",
    borderActive: "border-emerald-600",
    btnActive: "bg-emerald-600 text-black",
  },
  todos: {
    label: "Todos os Gastos",
    icon: <LayoutGrid className="h-4 w-4" />,
    accentBg: "bg-emerald-50",
    accentText: "text-emerald-700",
    borderActive: "border-emerald-600",
    btnActive: "bg-emerald-600 text-black",
  },
};

function StatCard({
  label,
  value,
  sub,
  accentBg,
  accentText,
  loading,
}: {
  label: string;
  value: string;
  sub?: string;
  accentBg: string;
  accentText: string;
  loading?: boolean;
}) {
  return (
    <Card className={`border-0 ${accentBg}`}>
      <CardHeader className="pb-2">
        <CardDescription className={`font-medium ${accentText}`}>
          {label}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className={`text-2xl font-bold ${accentText}`}>
          {loading ? "..." : value}
        </p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </CardContent>
    </Card>
  );
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const casaId = searchParams.get("casaId");
  const mesAtual = new Date().toISOString().slice(0, 7);
  const [mesSelecionado, setMesSelecionado] = useState(mesAtual);
  const [aba, setAba] = useState<Aba>("residencia");

  const { data: casas } = useQuery({
    queryKey: ["casas"],
    queryFn: () => api<Casa[]>("/casas"),
  });

  const casaSelecionada = casaId || (casas?.length ? casas[0].id : null);
  const casaNome = casas?.find((c: Casa) => c.id === casaSelecionada)?.nome;
  const veioDaCasa = !!casaId;

  const { data: dashboardCasa, isLoading: loadingCasa } = useQuery({
    queryKey: ["dashboard-casa", casaSelecionada, mesSelecionado],
    queryFn: () =>
      api(`/dashboard/casa/${casaSelecionada}?mes=${mesSelecionado}`),
    enabled: !!casaSelecionada,
  });

  const { data: dashboardPessoal } = useQuery({
    queryKey: ["dashboard-pessoal", casaSelecionada, mesSelecionado],
    queryFn: () =>
      api(
        `/dashboard/pessoal?casaId=${casaSelecionada || ""}&mes=${mesSelecionado}`,
      ),
  });

  const { data: contasPessoais, isLoading: loadingContas } = useQuery({
    queryKey: ["contas-pessoais", mesSelecionado],
    queryFn: () =>
      api<ContaPessoal[]>(`/contas-pessoais?mes=${mesSelecionado}`),
  });

  // Totais pessoais: soma das parcelas mensais
  const totalPessoalMes =
    contasPessoais?.reduce((s, c) => s + c.valor_parcela, 0) ?? 0;
  const totalPessoalCompras =
    contasPessoais?.reduce((s, c) => s + c.valor_total, 0) ?? 0;

  // Totais combinados
  const totalTodosMes = (dashboardPessoal?.deve ?? 0) + totalPessoalMes;
  const totalTodasCompras =
    (dashboardCasa?.totalCompras ?? 0) + totalPessoalCompras;

  const cfg = ABA_CONFIG[aba];

  const chartColors = {
    residencia: ["#10b981", "#059669", "#047857", "#065f46", "#064e3b"],
    pessoal: ["#3b82f6", "#2563eb", "#1d4ed8", "#1e40af", "#1e3a8a"],
    todos: ["#8b5cf6", "#7c3aed", "#6d28d9", "#5b21b6", "#4c1d95"],
  };

  const chartData = dashboardCasa?.gastosPorCategoria?.length
    ? {
        labels: dashboardCasa.gastosPorCategoria.map(
          (g: { categoria: string }) => g.categoria,
        ),
        datasets: [
          {
            data: dashboardCasa.gastosPorCategoria.map(
              (g: { valor: number }) => g.valor,
            ),
            backgroundColor: chartColors[aba],
          },
        ],
      }
    : null;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Breadcrumb quando vindo de uma casa */}
      {veioDaCasa && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <a
            href="/dashboard/casas"
            className="inline-flex items-center gap-1.5 hover:text-slate-800 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Minhas Casas
          </a>
          <span>/</span>
          <span className="text-slate-700 font-medium">{casaNome}</span>
        </div>
      )}

      {/* Cabeçalho */}
      <div className="flex flex-col items-center sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="text-center sm:text-left">
          <h1 className="text-3xl font-bold text-slate-800">
            {veioDaCasa && casaNome ? casaNome : "Dashboard"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {veioDaCasa
              ? "Dashboard da residência"
              : "Visão geral das suas finanças"}
          </p>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shadow-sm">
          <button
            type="button"
            onClick={() => setMesSelecionado((m) => somarMes(m, -1))}
            className="px-3 py-2 hover:bg-emerald-50 hover:text-emerald-700 transition-colors text-slate-500"
            aria-label="Mês anterior"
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
            aria-label="Próximo mês"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Seletor de casa */}
      {casaSelecionada && casas?.length && (
        <div className="flex gap-2 flex-wrap">
          {casas.map((c: Casa) => (
            <a
              key={c.id}
              href={`/dashboard?casaId=${c.id}`}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                casaSelecionada === c.id
                  ? "bg-emerald-600 text-black"
                  : "bg-white border text-slate-600 hover:bg-slate-50"
              }`}
            >
              {c.nome}
            </a>
          ))}
        </div>
      )}

      {/* Abas */}
      <div className="flex flex-col sm:flex-row gap-2">
        {(Object.entries(ABA_CONFIG) as [Aba, (typeof ABA_CONFIG)[Aba]][]).map(
          ([key, config]) => (
            <button
              key={key}
              type="button"
              onClick={() => setAba(key)}
              className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium border transition-colors w-full sm:flex-1 ${
                aba === key
                  ? `${config.btnActive} border-transparent`
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {config.icon}
              {config.label}
            </button>
          ),
        )}
      </div>

      {/* Cards — Residência */}
      {aba === "residencia" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Gasto no mês (parcelas)"
            value={`R$ ${(dashboardCasa?.totalGastoMes ?? 0).toFixed(2)}`}
            sub="Valor das parcelas deste mês"
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingCasa}
          />
          <StatCard
            label="Total das compras"
            value={`R$ ${(dashboardCasa?.totalCompras ?? 0).toFixed(2)}`}
            sub="Valor integral das compras"
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingCasa}
          />
          <StatCard
            label="Total pago"
            value={`R$ ${(dashboardCasa?.totalPago ?? 0).toFixed(2)}`}
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingCasa}
          />
          <StatCard
            label="Total em aberto"
            value={`R$ ${(dashboardCasa?.totalAberto ?? 0).toFixed(2)}`}
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingCasa}
          />
        </div>
      )}

      {/* Cards — Minhas Contas */}
      {aba === "pessoal" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total mensal (parcelas)"
            value={`R$ ${totalPessoalMes.toFixed(2)}`}
            sub="Soma das parcelas mensais"
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingContas}
          />
          <StatCard
            label="Total das dívidas"
            value={`R$ ${totalPessoalCompras.toFixed(2)}`}
            sub="Valor total das contas"
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingContas}
          />
          <StatCard
            label="Você deve à casa"
            value={`R$ ${(dashboardPessoal?.deve ?? 0).toFixed(2)}`}
            accentBg="bg-emerald-50"
            accentText="text-red-600"
          />
          <StatCard
            label="Você tem a receber"
            value={`R$ ${(dashboardPessoal?.temReceber ?? 0).toFixed(2)}`}
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
          />
        </div>
      )}

      {/* Cards — Todos os Gastos */}
      {aba === "todos" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Meu total a pagar"
            value={`R$ ${totalTodosMes.toFixed(2)}`}
            sub="Minha parte no rateio + contas pessoais"
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingCasa || loadingContas}
          />
          <StatCard
            label="Total compras + dívidas"
            value={`R$ ${totalTodasCompras.toFixed(2)}`}
            sub="Valor integral de tudo"
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingCasa || loadingContas}
          />
          <StatCard
            label="Gasto residência"
            value={`R$ ${(dashboardCasa?.totalGastoMes ?? 0).toFixed(2)}`}
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingCasa}
          />
          <StatCard
            label="Minhas contas pessoais"
            value={`R$ ${totalPessoalMes.toFixed(2)}`}
            accentBg="bg-emerald-50"
            accentText="text-emerald-700"
            loading={loadingContas}
          />
        </div>
      )}

      {/* Listas detalhadas — Minhas Contas */}
      {aba === "pessoal" && contasPessoais && contasPessoais.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-emerald-700">Minhas contas</CardTitle>
            <CardDescription>Detalhamento das contas pessoais</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {contasPessoais.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between py-2 border-b last:border-0"
              >
                <span className="text-sm font-medium">{c.descricao}</span>
                <div className="text-right">
                  <p className="text-sm font-semibold text-emerald-700">
                    R$ {c.valor_parcela.toFixed(2)}/mês
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Total: R$ {c.valor_total.toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Gráfico + resumo pessoal (residência e todos) */}
      {aba !== "pessoal" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Gastos por categoria</CardTitle>
              <CardDescription>
                Distribuição das despesas no mês
              </CardDescription>
            </CardHeader>
            <CardContent>
              {chartData ? (
                <div className="h-64">
                  <Doughnut
                    data={chartData}
                    options={{ maintainAspectRatio: false }}
                  />
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-8">
                  Nenhum dado para exibir
                </p>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Resumo pessoal</CardTitle>
                <CardDescription>Seu saldo na casa</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Você deve</span>
                  <span className="font-semibold text-destructive">
                    R$ {(dashboardPessoal?.deve ?? 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">
                    Você tem a receber
                  </span>
                  <span className="font-semibold text-emerald-600">
                    R$ {(dashboardPessoal?.temReceber ?? 0).toFixed(2)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Previsão próximo mês</CardTitle>
                <CardDescription>Despesas já cadastradas</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">
                  R$ {(dashboardCasa?.previsaoProximoMes ?? 0).toFixed(2)}
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="animate-pulse">Carregando...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
