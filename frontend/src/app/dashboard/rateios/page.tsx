'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface Casa {
  id: string
  nome: string
}

interface Liquidacao {
  pagamentos: { pagador: { nome: string }; recebedor: { nome: string }; valor: number }[]
  saldos: { membro: { nome: string }; saldo: number }[]
}

export default function RateiosPage() {
  const [casaId, setCasaId] = useState('')
  const queryClient = useQueryClient()
  const mesAtual = new Date().toISOString().slice(0, 7)

  const { data: casas } = useQuery({
    queryKey: ['casas'],
    queryFn: () => api<Casa[]>('/casas'),
  })

  const casaSelecionada = casaId || casas?.[0]?.id

  const { data: liquidacao } = useQuery({
    queryKey: ['liquidacao', casaSelecionada, mesAtual],
    queryFn: () => api<Liquidacao>(`/casas/${casaSelecionada}/liquidacao?mes=${mesAtual}`),
    enabled: !!casaSelecionada,
  })

  const marcarPagoMutation = useMutation({
    mutationFn: (rateioId: string) =>
      api(`/casas/${casaSelecionada}/rateios/${rateioId}/pagar`, { method: 'PUT' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['liquidacao', casaSelecionada] })
      queryClient.invalidateQueries({ queryKey: ['rateios', casaSelecionada] })
    },
  })

  const confirmarMutation = useMutation({
    mutationFn: (rateioId: string) =>
      api(`/casas/${casaSelecionada}/rateios/${rateioId}/confirmar`, { method: 'PUT' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['liquidacao', casaSelecionada] })
    },
  })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Rateios e Liquidação</h1>
        <p className="text-muted-foreground mt-1">Quem deve pagar quem</p>
      </div>

      <div className="flex gap-2">
        {casas?.map((c) => (
          <Button
            key={c.id}
            variant={casaSelecionada === c.id ? 'default' : 'outline'}
            size="sm"
            onClick={() => setCasaId(c.id)}
          >
            {c.nome}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pagamentos necessários</CardTitle>
          <CardDescription>Menor quantidade de transferências para liquidar dívidas</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-3">
            {liquidacao?.pagamentos?.map((p, i) => (
              <li key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-50">
                <span>
                  <strong>{p.pagador?.nome}</strong> paga R$ {p.valor?.toFixed(2)} para{' '}
                  <strong>{p.recebedor?.nome}</strong>
                </span>
              </li>
            ))}
          </ul>
          {(!liquidacao?.pagamentos || liquidacao.pagamentos.length === 0) && (
            <p className="text-muted-foreground text-center py-8">Nenhum pagamento pendente</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Saldos</CardTitle>
          <CardDescription>Saldo de cada membro (positivo = recebe, negativo = paga)</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {liquidacao?.saldos?.map((s, i) => (
              <li key={i} className="flex justify-between">
                <span>{s.membro?.nome}</span>
                <span className={s.saldo >= 0 ? 'text-emerald-600' : 'text-destructive'}>
                  R$ {s.saldo?.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  )
}
