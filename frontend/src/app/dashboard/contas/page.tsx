'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface ContaPessoal {
  id: string
  descricao: string
  valor_total: number
  parcelas: number
  valor_parcela: number
  parcela_atual: number
  mes_referencia: string
}

export default function ContasPage() {
  const [descricao, setDescricao] = useState('')
  const [valorTotal, setValorTotal] = useState('')
  const [parcelas, setParcelas] = useState('')
  const queryClient = useQueryClient()
  const mesAtual = new Date().toISOString().slice(0, 7)

  const { data: contas } = useQuery({
    queryKey: ['contas-pessoais'],
    queryFn: () => api<ContaPessoal[]>('/contas-pessoais'),
  })

  const { data: proximasVencimento } = useQuery({
    queryKey: ['contas-proximas'],
    queryFn: () => api<ContaPessoal[]>('/contas-pessoais/proximas-vencimento'),
  })

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api('/contas-pessoais', {
        method: 'POST',
        body: JSON.stringify({
          descricao: data.descricao,
          valor_total: Number(data.valor_total),
          parcelas: Number(data.parcelas),
          mes_referencia: mesAtual,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contas-pessoais'] })
      queryClient.invalidateQueries({ queryKey: ['contas-proximas'] })
      setDescricao('')
      setValorTotal('')
      setParcelas('')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate({ descricao, valor_total: valorTotal, parcelas })
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Minhas Contas</h1>
          <p className="text-muted-foreground mt-1">Contas pessoais (fora do rateio)</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Nova Conta</Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Nova Conta Pessoal</DialogTitle>
                <DialogDescription>Cartão de crédito, empréstimo, etc.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <Input
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Ex: Cartão Nubank"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Valor Total (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={valorTotal}
                    onChange={(e) => setValorTotal(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Parcelas</Label>
                  <Input
                    type="number"
                    min="1"
                    value={parcelas}
                    onChange={(e) => setParcelas(e.target.value)}
                    required
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Salvando...' : 'Salvar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {proximasVencimento?.length ? (
        <Card>
          <CardHeader>
            <CardTitle>Próximas do vencimento</CardTitle>
            <CardDescription>Contas que vencem nos próximos 7 dias</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {proximasVencimento.map((c) => (
                <li key={c.id} className="flex justify-between">
                  <span>{c.descricao}</span>
                  <span>R$ {c.valor_parcela.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <div className="space-y-4">
        {contas?.map((c) => (
          <Card key={c.id}>
            <CardHeader>
              <CardTitle>{c.descricao}</CardTitle>
              <CardDescription>
                {c.parcela_atual}/{c.parcelas} parcelas • R$ {c.valor_parcela.toFixed(2)}/mês
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm">
                Total: R$ {c.valor_total.toFixed(2)} • Mês ref: {c.mes_referencia}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!contas || contas.length === 0) && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma conta pessoal cadastrada.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
