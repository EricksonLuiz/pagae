'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface Casa {
  id: string
  nome: string
  membros: { id: string; nome: string }[]
}

interface Despesa {
  id: string
  descricao: string
  valor: number
  categoria: string
  mes_referencia: string
  status: string
  quem_pagou: string
}

export default function DespesasPage() {
  const [casaId, setCasaId] = useState('')
  const [descricao, setDescricao] = useState('')
  const [valor, setValor] = useState('')
  const [categoria, setCategoria] = useState('')
  const [quemPagou, setQuemPagou] = useState('')
  const [parcelas, setParcelas] = useState('')
  const queryClient = useQueryClient()

  const mesAtual = new Date().toISOString().slice(0, 7)

  const { data: casas } = useQuery({
    queryKey: ['casas'],
    queryFn: () => api<Casa[]>('/casas'),
  })

  const casaSelecionada = casaId || casas?.[0]?.id
  const casa = casas?.find((c) => c.id === casaSelecionada)
  const primeiroMembro = casa?.membros?.[0]

  const { data: despesas } = useQuery({
    queryKey: ['despesas', casaSelecionada],
    queryFn: () => api<Despesa[]>(`/casas/${casaSelecionada}/despesas?mes=${mesAtual}`),
    enabled: !!casaSelecionada,
  })

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      api(`/casas/${casaSelecionada}/despesas`, {
        method: 'POST',
        body: JSON.stringify({
          descricao: data.descricao,
          valor: Number(data.valor),
          categoria: data.categoria,
          quem_pagou: data.quem_pagou,
          mes_referencia: mesAtual,
          quantidade_parcelas: data.parcelas ? Number(data.parcelas) : undefined,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['despesas', casaSelecionada] })
      setDescricao('')
      setValor('')
      setCategoria('')
      setParcelas('')
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
        createMutation.mutate({
      descricao,
      valor,
      categoria: categoria || 'Outros',
      quem_pagou: quemPagou || primeiroMembro?.id,
      parcelas: parcelas || undefined,
    })
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Despesas</h1>
          <p className="text-muted-foreground mt-1">Mês: {mesAtual}</p>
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
      </div>

      <div className="flex justify-end">
        <Dialog>
          <DialogTrigger asChild>
            <Button disabled={!casaSelecionada}>Nova Despesa</Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleSubmit}>
              <DialogHeader>
                <DialogTitle>Nova Despesa</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>Descrição</Label>
                  <Input
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Ex: Mercado"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Valor (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Categoria</Label>
                  <Select value={categoria} onValueChange={setCategoria}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Alimentação">Alimentação</SelectItem>
                      <SelectItem value="Contas">Contas</SelectItem>
                      <SelectItem value="Compras">Compras</SelectItem>
                      <SelectItem value="Lazer">Lazer</SelectItem>
                      <SelectItem value="Outros">Outros</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Quem pagou</Label>
                  <Select value={quemPagou || primeiroMembro?.id} onValueChange={setQuemPagou}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {casa?.membros?.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Parcelas (opcional)</Label>
                  <Input
                    type="number"
                    min="2"
                    value={parcelas}
                    onChange={(e) => setParcelas(e.target.value)}
                    placeholder="Ex: 3 para 3x"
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

      <div className="space-y-4">
        {despesas?.map((d) => (
          <Card key={d.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{d.descricao}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {d.categoria} • R$ {d.valor.toFixed(2)} • {d.mes_referencia}
              </p>
            </CardHeader>
          </Card>
        ))}
      </div>

      {(!despesas || despesas.length === 0) && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma despesa neste mês.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
