'use client'

import { Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useSearchParams } from 'next/navigation'
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'

ChartJS.register(ArcElement, Tooltip, Legend)

interface Casa {
  id: string
  nome: string
}

function DashboardContent() {
  const searchParams = useSearchParams()
  const casaId = searchParams.get('casaId')

  const { data: casas } = useQuery({
    queryKey: ['casas'],
    queryFn: () => api<Casa[]>('/casas'),
  })

  const casaSelecionada = casaId || (casas?.length ? casas[0].id : null)

  const { data: dashboardCasa, isLoading: loadingCasa } = useQuery({
    queryKey: ['dashboard-casa', casaSelecionada],
    queryFn: () => api(`/dashboard/casa/${casaSelecionada}`),
    enabled: !!casaSelecionada,
  })

  const { data: dashboardPessoal } = useQuery({
    queryKey: ['dashboard-pessoal', casaSelecionada],
    queryFn: () => api(`/dashboard/pessoal?casaId=${casaSelecionada || ''}`),
  })

  const chartData = dashboardCasa?.gastosPorCategoria?.length
    ? {
        labels: dashboardCasa.gastosPorCategoria.map((g: { categoria: string }) => g.categoria),
        datasets: [
          {
            data: dashboardCasa.gastosPorCategoria.map((g: { valor: number }) => g.valor),
            backgroundColor: ['#10b981', '#059669', '#047857', '#065f46', '#064e3b'],
          },
        ],
      }
    : null

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Visão geral das suas finanças</p>
      </div>

      {casaSelecionada && casas?.length && (
        <div className="flex gap-2 flex-wrap">
          {casas.map((c: Casa) => (
            <a
              key={c.id}
              href={`/dashboard?casaId=${c.id}`}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                casaSelecionada === c.id ? 'bg-emerald-600 text-white' : 'bg-white border text-slate-600 hover:bg-slate-50'
              }`}
            >
              {c.nome}
            </a>
          ))}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total gasto no mês</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">
              R$ {loadingCasa ? '...' : (dashboardCasa?.totalGasto ?? 0).toFixed(2)}
            </CardTitle>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total pago</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">
              R$ {(dashboardCasa?.totalPago ?? 0).toFixed(2)}
            </CardTitle>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total em aberto</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">
              R$ {(dashboardCasa?.totalAberto ?? 0).toFixed(2)}
            </CardTitle>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Média por pessoa</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">
              R$ {(dashboardCasa?.valorMedioPorPessoa ?? 0).toFixed(2)}
            </CardTitle>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Gastos por categoria</CardTitle>
            <CardDescription>Distribuição das despesas no mês</CardDescription>
          </CardHeader>
          <CardContent>
            {chartData ? (
              <div className="h-64">
                <Doughnut data={chartData} options={{ maintainAspectRatio: false }} />
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">Nenhum dado para exibir</p>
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
                <span className="font-semibold text-destructive">R$ {(dashboardPessoal?.deve ?? 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Você tem a receber</span>
                <span className="font-semibold text-emerald-600">R$ {(dashboardPessoal?.temReceber ?? 0).toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Previsão próximo mês</CardTitle>
              <CardDescription>Despesas já cadastradas</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">R$ {(dashboardCasa?.previsaoProximoMes ?? 0).toFixed(2)}</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="animate-pulse">Carregando...</div>}>
      <DashboardContent />
    </Suspense>
  )
}
