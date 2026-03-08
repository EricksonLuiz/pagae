'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function HomePage() {
  const { usuario, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!isLoading) {
      if (usuario) router.push('/dashboard')
      else router.push('/login')
    }
  }, [usuario, isLoading, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50">
        <div className="animate-pulse text-emerald-600 font-semibold">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-50">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-emerald-800 mb-4">Pagaê</h1>
        <p className="text-emerald-600 mb-6">Divida despesas entre moradores</p>
        <Link href="/login">
          <Button>Entrar</Button>
        </Link>
      </div>
    </div>
  )
}
