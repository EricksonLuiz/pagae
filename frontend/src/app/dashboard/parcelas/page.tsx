'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface Casa {
  id: string
  nome: string
}

interface Despesa {
  id: string
  descricao: string
  valor: number
  quantidade_parcelas?: number
  parcelas?: { numero: number; valor: number; mes_referencia: string; status: string }[]
}

export default function ParcelasPage() {
  const [casaId, setCasaId] = useState('')
  const mesAtual = new Date().toISOString().slice(0, 7)

  const { data: casas } = useQuery({
    queryKey: ['casas'],
    queryFn: () => api<Casa[]>('/casas'),
  })

  const casaSelecionada = casaId || casas?.[0]?.id

  const { data: despesas } = useQuery({
    queryKey: ['despesas-parcelas', casaSelecionada],
    queryFn: () => api<Despesa[]>(`/casas/${casaSelecionada}/despesas`),
    enabled: !!casaSelecionada,
  })

  const despesasParceladas = despesas?.filter((d) => d.quantidade_parcelas && d.quantidade_parcelas > 1) || []

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Parcelas</h1>
        <p className="text-muted-foreground mt-1">Despesas parceladas</p>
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

      <div className="space-y-4">
        {despesasParceladas.map((d) => (
          <Card key={d.id}>
            <CardHeader>
              <CardTitle>{d.descricao}</CardTitle>
              <p className="text-sm text-muted-foreground">
                Total: R$ {d.valor.toFixed(2)} • {d.quantidade_parcelas}x de R${' '}
                {(d.valor / (d.quantidade_parcelas || 1)).toFixed(2)}
              </p>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {d.parcelas?.map((p) => (
                  <li key={p.numero} className="flex justify-between text-sm">
                    <span>
                      Parcela {p.numero}/{d.quantidade_parcelas} - {p.mes_referencia}
                    </span>
                    <span className={p.status === 'ativa' ? 'text-emerald-600 font-medium' : 'text-muted-foreground'}>
                      R$ {p.valor.toFixed(2)} ({p.status})
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>

      {despesasParceladas.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma despesa parcelada.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
