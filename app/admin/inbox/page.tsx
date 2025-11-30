'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { AlertCircle, ArrowRight, Clock, Inbox as InboxIcon } from 'lucide-react'

type Demand = {
  id: string
  title: string
  requester_name: string
  request_date: string
  deadline_date: string | null
  status: string
  priority: string
  type_demanda: string | null
}

export default function InboxPage() {
  const [demands, setDemands] = useState<Demand[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchInbox() {
      const { data, error } = await supabase
        .from('demands')
        .select('*')
        .eq('status', 'pending')
        .order('request_date', { ascending: true })

      if (error) console.error('Erro ao buscar triagem:', error)
      else setDemands(data || [])
      
      setLoading(false)
    }
    fetchInbox()
  }, [])

  if (loading) return <div className="p-8 text-center text-slate-500">Carregando demandas...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Triagem de Demandas</h1>
          <p className="text-slate-500 mt-1">Valide, classifique e delegue as novas solicitações.</p>
        </div>
        <div className="bg-blue-50 text-blue-700 px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2">
          <InboxIcon size={16} />
          {demands.length} Pendentes
        </div>
      </div>

      <div className="grid gap-4">
        {demands.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-lg border border-dashed border-slate-300">
            <div className="bg-slate-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <InboxIcon className="text-slate-400" size={32} />
            </div>
            <h3 className="text-lg font-medium text-slate-900">Caixa de entrada limpa!</h3>
            <p className="text-slate-500">Nenhuma demanda aguardando triagem no momento.</p>
          </div>
        ) : (
          demands.map((demand) => (
            <Link href={`/admin/inbox/${demand.id}`} key={demand.id} className="block">
              <div className="saas-card p-6 flex items-center justify-between group hover:border-primary/50 cursor-pointer transition-all">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                      {demand.type_demanda || 'Geral'}
                    </span>
                    {demand.priority === 'urgent' && (
                      <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-0.5 rounded flex items-center gap-1 border border-red-100">
                        <AlertCircle size={12} /> Urgente
                      </span>
                    )}
                  </div>
                  
                  <h3 className="text-lg font-semibold text-slate-900 group-hover:text-primary transition-colors">
                    {demand.title}
                  </h3>
                  
                  <div className="flex items-center gap-4 text-sm text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock size={14} />
                      {format(new Date(demand.request_date), "d 'de' MMM, HH:mm", { locale: ptBR })}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span>Solicitante: <span className="font-medium text-slate-700">{demand.requester_name || 'N/A'}</span></span>
                  </div>
                </div>

                <div className="flex items-center gap-6">
                  {demand.deadline_date && (
                     <div className="text-right hidden md:block">
                        <p className="text-xs text-slate-400 uppercase tracking-wide">Prazo Desejado</p>
                        <p className="font-medium text-slate-700">
                          {format(new Date(demand.deadline_date), "dd/MM/yyyy")}
                        </p>
                     </div>
                  )}
                  
                  <button className="bg-slate-900 text-white px-5 py-2.5 rounded-lg text-sm font-medium group-hover:bg-primary transition-all flex items-center gap-2 shadow-sm group-hover:shadow-md">
                    Triar
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  )
}