'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  LayoutDashboard, Inbox, KanbanSquare, Users, Settings, LogOut, 
  Layers, PlusCircle 
} from 'lucide-react'
import { clsx } from 'clsx'
import { supabase } from '@/lib/supabaseClient'
import { NotificationBell } from './NotificationBell'

// Itens fixos do menu
const staticItems = [
  { name: 'Painel Geral', href: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Triagem (Inbox)', href: '/admin/inbox', icon: Inbox },
]

const bottomItems = [
  { name: 'Minhas Tarefas', href: '/admin/projects', icon: KanbanSquare },
  { name: 'Equipe', href: '/admin/team', icon: Users },
  { name: 'Configurações', href: '/admin/settings', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  const [workflows, setWorkflows] = useState<any[]>([])

  // Busca os fluxos para montar o menu dinamicamente
  useEffect(() => {
    async function loadWorkflows() {
      const { data } = await supabase
        .from('workflows')
        .select('id, name')
        .order('name')
      
      setWorkflows(data || [])
    }
    
    loadWorkflows()

    const channel = supabase
      .channel('workflows_sidebar_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'workflows' }, () => {
        loadWorkflows()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  // --- FUNÇÃO DE LOGOUT (NOVA) ---
  const handleLogout = async () => {
    // 1. Avisa o Supabase para destruir a sessão
    await supabase.auth.signOut()
    
    // 2. Força o redirecionamento via navegador (mais seguro contra erros de cache/loop)
    window.location.href = '/login'
  }

  return (
    <aside className="w-64 bg-sidebar text-sidebar-foreground h-screen fixed left-0 top-0 flex flex-col border-r border-slate-800 z-50">
      <div className="p-6">
        <h1 className="text-xl font-bold tracking-tight text-white">Gestão Coms.</h1>
        <p className="text-xs text-slate-400 mt-1">SaaS Interno V2</p>
      </div>

      <nav className="flex-1 px-4 space-y-6 overflow-y-auto custom-scrollbar">
        
        {/* 1. Módulos Fixos */}
        <div className="space-y-1">
          {staticItems.map((item) => (
            <NavItem key={item.href} item={item} pathname={pathname} />
          ))}
        </div>

        {/* 2. Fluxos Dinâmicos */}
        <div>
          <div className="px-3 mb-2 text-xs font-bold text-slate-500 uppercase tracking-wider flex justify-between items-center">
            Fluxos de Trabalho
            <Link href="/admin/settings" title="Criar Novo"><PlusCircle size={12} className="hover:text-white cursor-pointer"/></Link>
          </div>
          
          <div className="space-y-1">
            {workflows.length === 0 ? (
              <p className="px-3 text-xs text-slate-600 italic">Carregando...</p>
            ) : (
              workflows.map((wf) => (
                <Link
                  key={wf.id}
                  href={`/admin/board/${wf.id}`}
                  className={clsx(
                    'flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors',
                    pathname === `/admin/board/${wf.id}`
                      ? 'bg-primary text-primary-foreground shadow-sm' 
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  )}
                >
                  <Layers size={18} />
                  <span className="truncate">{wf.name}</span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* 3. Gestão e Pessoal */}
        <div className="space-y-1">
          <div className="px-3 mb-2 text-xs font-bold text-slate-500 uppercase tracking-wider">Gestão</div>
          {bottomItems.map((item) => (
            <NavItem key={item.href} item={item} pathname={pathname} />
          ))}
        </div>

      </nav>

      {/* RODAPÉ: SAIR + NOTIFICAÇÕES */}
      <div className="p-4 border-t border-slate-800 flex items-center justify-between">
        <button 
          onClick={handleLogout} // <--- AQUI ESTAVA FALTANDO
          className="flex items-center gap-3 text-sm text-red-400 hover:text-red-300 transition-colors"
        >
          <LogOut size={18} />
          Sair
        </button>
        
        <NotificationBell />
      </div>
    </aside>
  )
}

function NavItem({ item, pathname }: any) {
  const isActive = pathname.startsWith(item.href)
  return (
    <Link
      href={item.href}
      className={clsx(
        'flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-md transition-colors',
        isActive 
          ? 'bg-primary text-primary-foreground shadow-sm' 
          : 'text-slate-400 hover:bg-white/5 hover:text-white'
      )}
    >
      <item.icon size={18} />
      {item.name}
    </Link>
  )
}