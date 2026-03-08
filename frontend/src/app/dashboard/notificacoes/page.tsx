'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface Notificacao {
  id: string
  tipo: string
  mensagem: string
  lido: boolean
  criado_em: string
}

export default function NotificacoesPage() {
  const queryClient = useQueryClient()

  const { data: notificacoes } = useQuery({
    queryKey: ['notificacoes'],
    queryFn: () => api<Notificacao[]>('/notificacoes'),
  })

  const marcarLidasMutation = useMutation({
    mutationFn: () => api('/notificacoes/marcar-todas', { method: 'PUT' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notificacoes'] }),
  })

  const formatDate = (d: string) => new Date(d).toLocaleString('pt-BR')

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Notificações</h1>
          <p className="text-muted-foreground mt-1">Novos rateios, pagamentos e lembretes</p>
        </div>
        {notificacoes?.some((n) => !n.lido) && (
          <Button variant="outline" onClick={() => marcarLidasMutation.mutate()}>
            Marcar todas como lidas
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {notificacoes?.map((n) => (
          <Card key={n.id} className={n.lido ? 'opacity-75' : ''}>
            <CardContent className="pt-6">
              <p className="text-sm">{n.mensagem}</p>
              <p className="text-xs text-muted-foreground mt-2">{formatDate(n.criado_em)}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {(!notificacoes || notificacoes.length === 0) && (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Nenhuma notificação.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
