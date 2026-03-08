'use client'

import { useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/auth-context'
import { Button } from '@/components/ui/button'
import {
  LayoutDashboard,
  Home,
  Receipt,
  Users,
  Wallet,
  Bell,
  History,
  Settings,
  LogOut,
  CreditCard,
} from 'lucide-react'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/casas', label: 'Minhas Casas', icon: Home },
  { href: '/dashboard/despesas', label: 'Despesas', icon: Receipt },
  { href: '/dashboard/rateios', label: 'Rateios', icon: Users },
  { href: '/dashboard/parcelas', label: 'Parcelas', icon: CreditCard },
  { href: '/dashboard/contas', label: 'Minhas Contas', icon: Wallet },
  { href: '/dashboard/notificacoes', label: 'Notificações', icon: Bell },
  { href: '/dashboard/historico', label: 'Histórico', icon: History },
  { href: '/dashboard/configuracoes', label: 'Configurações', icon: Settings },
]

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const { usuario, isLoading, logout } = useAuth()
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isLoading && !usuario) {
      router.push('/login')
    }
  }, [usuario, isLoading, router])

  if (isLoading || !usuario) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6 border-b">
          <h1 className="text-xl font-bold text-emerald-700">Pagaê</h1>
          <p className="text-sm text-muted-foreground mt-1">{usuario.nome || usuario.email}</p>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href))
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>
        <div className="p-4 border-t">
          <Button variant="ghost" className="w-full justify-start" onClick={logout}>
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-8">
        {children}
      </main>
    </div>
  )
}
