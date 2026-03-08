'use client'

import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'

export default function ConfiguracoesPage() {
  const { usuario } = useAuth()

  const { data: user } = useQuery({
    queryKey: ['usuario'],
    queryFn: () => api('/usuarios/me'),
  })

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Configurações</h1>
        <p className="text-muted-foreground mt-1">Gerencie sua conta</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dados da conta</CardTitle>
          <CardDescription>Informações do seu perfil</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <p><strong>Nome:</strong> {user?.nome || usuario?.nome}</p>
          <p><strong>Email:</strong> {user?.email || usuario?.email}</p>
        </CardContent>
      </Card>
    </div>
  )
}
