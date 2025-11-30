'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '@/lib/supabaseClient'
import { Users, Briefcase, CheckCircle2, AlertCircle } from 'lucide-react'

type Profile = {
  id: string
  full_name: string
  area: string
  role: string
  avatar_url: string | null
}

type TeamMemberMetrics = Profile & {
  active_tasks: number
  completed_tasks: number
}

export default function TeamListPage() {
  const [members, setMembers] = useState<TeamMemberMetrics[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchTeamData() {
      // 1. Busca perfis
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .order('full_name')

      // 2. Busca todas as tarefas (para calcular métricas no front)
      // (Em apps gigantes faríamos count no banco, mas aqui é mais rápido assim)
      const { data: tasks } = await supabase
        .from('tasks')
        .select('assignee_id, status')

      if (profiles && tasks) {
        // Calcula as métricas para cada membro
        const membersWithMetrics = profiles.map(profile => {
          const userTasks = tasks.filter(t => t.assignee_id === profile.id)
          const active = userTasks.filter(t => t.status !== 'done').length
          const completed = userTasks.filter(t => t.status === 'done').length

          return {
            ...profile,
            active_tasks: active,
            completed_tasks: completed
          }
        })
        setMembers(membersWithMetrics)
      }
      setLoading(false)
    }

    fetchTeamData()
  }, [])

  if (loading) return <div className="p-8 text-center text-slate-400">Carregando equipe...</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Gestão de Equipe</h1>
          <p className="text-slate-500 mt-1">Acompanhe a carga de trabalho e performance do time.</p>
        </div>
        <div className="bg-slate-100 text-slate-600 px-4 py-2 rounded-full text-sm font-medium flex items-center gap-2">
          <Users size={16} />
          {members.length} Colaboradores
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {members.map((member) => (
          <Link href={`/admin/team/${member.id}`} key={member.id} className="block group">
            <div className="saas-card p-6 h-full flex flex-col justify-between hover:border-primary/50 transition-all cursor-pointer relative overflow-hidden">
              
              {/* Barra lateral de status (Visual) */}
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${member.active_tasks > 3 ? 'bg-amber-400' : 'bg-primary'}`} />

              <div>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    {/* Avatar Placeholder */}
                    <div className="w-12 h-12 rounded-full bg-slate-200 flex items-center justify-center text-lg font-bold text-slate-600 border-2 border-white shadow-sm">
                      {member.full_name?.substring(0,2).toUpperCase() || 'U'}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 group-hover:text-primary transition-colors">
                        {member.full_name}
                      </h3>
                      <span className="text-xs font-medium text-slate-500 uppercase tracking-wider bg-slate-100 px-2 py-0.5 rounded">
                        {member.area}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Métricas Rápidas */}
                <div className="grid grid-cols-2 gap-4 mt-6">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                    <div className="flex items-center gap-2 text-slate-500 text-xs font-medium uppercase mb-1">
                      <Briefcase size={12} /> Ativas
                    </div>
                    <div className={`text-2xl font-bold ${member.active_tasks > 3 ? 'text-amber-600' : 'text-slate-900'}`}>
                      {member.active_tasks}
                    </div>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg border border-green-100">
                    <div className="flex items-center gap-2 text-green-700 text-xs font-medium uppercase mb-1">
                      <CheckCircle2 size={12} /> Feitas
                    </div>
                    <div className="text-2xl font-bold text-green-700">
                      {member.completed_tasks}
                    </div>
                  </div>
                </div>
              </div>

              {/* Alerta de Sobrecarga (Simulado) */}
              {member.active_tasks > 5 && (
                <div className="mt-4 flex items-center gap-2 text-xs text-red-600 bg-red-50 p-2 rounded border border-red-100">
                  <AlertCircle size={14} />
                  <span>Alta carga de trabalho</span>
                </div>
              )}

            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}