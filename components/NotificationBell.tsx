'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { Bell } from 'lucide-react'
import Link from 'next/link'

export function NotificationBell() {
  const [count, setCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)
  const [notifications, setNotifications] = useState<any[]>([])

  // Busca notificações iniciais e ouve novas em tempo real
  useEffect(() => {
    fetchNotifications()

    // Realtime: Ouve inserts na tabela notifications para o usuário atual
    // (Simplificado: ouve tudo e filtra no fetch para garantir segurança)
    const channel = supabase
      .channel('notifications')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, () => {
        fetchNotifications()
      })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  async function fetchNotifications() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_read', false) // Pega só as não lidas para o contador
      .order('created_at', { ascending: false })
    
    if (data) {
      setNotifications(data)
      setCount(data.length)
    }
  }

  async function markAsRead(id: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    fetchNotifications()
  }

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative text-slate-400 hover:text-white transition-colors p-2"
      >
        <Bell size={20} />
        {count > 0 && (
          <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-slate-900"></span>
        )}
      </button>

      {/* Dropdown de Notificações */}
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-10 bottom-0 w-80 bg-white rounded-lg shadow-xl border border-slate-200 z-50 overflow-hidden animate-in fade-in slide-in-from-left-5">
            <div className="p-3 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
              <h3 className="font-bold text-slate-700 text-xs uppercase">Notificações</h3>
              <span className="text-xs text-slate-400">{count} novas</span>
            </div>
            
            <div className="max-h-[300px] overflow-y-auto custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs">
                  Nenhuma notificação nova.
                </div>
              ) : (
                notifications.map(notif => (
                  <div 
                    key={notif.id} 
                    className="p-3 border-b border-slate-100 hover:bg-slate-50 transition-colors cursor-pointer relative group"
                    onClick={() => markAsRead(notif.id)}
                  >
                    <Link href={notif.link || '#'} className="block">
                      <div className="font-bold text-slate-800 text-sm mb-1">{notif.title}</div>
                      <p className="text-xs text-slate-500 leading-snug">{notif.message}</p>
                    </Link>
                    <div className="absolute right-2 top-2 w-2 h-2 bg-blue-500 rounded-full"></div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}