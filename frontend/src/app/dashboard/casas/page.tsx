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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

interface Casa {
  id: string
  nome: string
  descricao?: string
  membros?: { id: string; nome: string; chave_pix?: string; role: string }[]
}

function AddMembroDialog({ casaId, onSuccess }: { casaId: string; onSuccess: () => void }) {
  const [email, setEmail] = useState('')
  const [nome, setNome] = useState('')
  const [erro, setErro] = useState('')
  const mutation = useMutation({
    mutationFn: (data: { email: string; nome?: string }) =>
      api(`/casas/${casaId}/membros`, { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      onSuccess()
      setEmail('')
      setNome('')
      setErro('')
    },
    onError: (err: Error) => setErro(err.message),
  })

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Convidar membro</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            mutation.mutate({ email, nome: nome || undefined })
          }}
        >
          <DialogHeader>
            <DialogTitle>Convidar membro</DialogTitle>
            <DialogDescription>Informe o email do usuário para adicionar à casa</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            {erro && <p className="text-sm text-destructive">{erro}</p>}
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-2">
              <Label>Nome (opcional)</Label>
              <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome de exibição" />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? 'Enviando...' : 'Convidar'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function CasasPage() {
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const queryClient = useQueryClient()

  const { data: casas } = useQuery({
    queryKey: ['casas'],
    queryFn: () => api<Casa[]>('/casas'),
  })

  const createMutation = useMutation({
    mutationFn: (data: { nome: string; descricao?: string }) =>
      api('/casas', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['casas'] })
      setNome('')
      setDescricao('')
    },
  })

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    createMutation.mutate({ nome, descricao: descricao || undefined })
  }

  const copyPix = (chave: string) => {
    navigator.clipboard.writeText(chave)
    alert('Chave PIX copiada!')
  }

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Minhas Casas</h1>
          <p className="text-muted-foreground mt-1">Gerencie suas casas e membros</p>
        </div>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Nova Casa</Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleCreate}>
              <DialogHeader>
                <DialogTitle>Nova Casa</DialogTitle>
                <DialogDescription>Crie uma nova casa para dividir despesas</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="nome">Nome</Label>
                  <Input
                    id="nome"
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Apartamento 101"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="descricao">Descrição</Label>
                  <Input
                    id="descricao"
                    value={descricao}
                    onChange={(e) => setDescricao(e.target.value)}
                    placeholder="Opcional"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={createMutation.isPending}>
                  {createMutation.isPending ? 'Criando...' : 'Criar'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {casas?.map((casa) => (
          <Card key={casa.id}>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>{casa.nome}</CardTitle>
                <CardDescription>{casa.descricao || 'Sem descrição'}</CardDescription>
              </div>
              <AddMembroDialog casaId={casa.id} onSuccess={() => queryClient.invalidateQueries({ queryKey: ['casas'] })} />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <h4 className="text-sm font-medium mb-2">Membros</h4>
                  <ul className="space-y-2">
                    {(casa.membros || []).map((m) => (
                      <li key={m.id} className="flex items-center justify-between text-sm">
                        <span>
                          {m.nome} {m.role === 'admin' && '(admin)'}
                        </span>
                        {m.chave_pix && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyPix(m.chave_pix!)}
                          >
                            Copiar PIX
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
                <a href={`/dashboard?casaId=${casa.id}`}>
                  <Button variant="outline" className="w-full">
                    Ver Dashboard
                  </Button>
                </a>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!casas || casas.length === 0) && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma casa cadastrada. Crie sua primeira casa para começar.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
