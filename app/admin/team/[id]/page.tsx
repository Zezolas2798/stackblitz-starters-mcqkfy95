'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { ArrowLeft, CheckCircle2, Clock, Briefcase, Calendar, MoreHorizontal } from 'lucide-react'
import { TaskDetailModal } from '@/components/TaskDetailModal'
import { formatDateUTC } from '@/lib/utils'

export default function MemberDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [tasks, setTasks] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)

  async function loadData() {
    setLoading(true)
    const { data: profileData } = await supabase.from('profiles').select('*').eq('id', params.id).single()
    setProfile(profileData)

    const { data: tasksData } = await supabase
      .from('tasks')
      .select(`*, demands ( title )`)
      .eq('assignee_id', params.id)
      .order('due_date', { ascending: true })
    
    setTasks(tasksData || [])
    setLoading(false)
  }

  useEffect(() => { 
    loadData() 
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id])

  if (loading) return <div className="p-8 text-center text-slate-400">Carregando perfil...</div>
  if (!profile) return <div className="p-8 text-center">Colaborador não encontrado.</div>

  const tasksTodo = tasks.filter(t => t.status !== 'done')
  const tasksDone = tasks.filter(t => t.status === 'done')

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10">
      <div>
        <button onClick={() => router.back()} className="flex items-center text-sm text-slate-500 hover:text-slate-900 mb-6 transition-colors">
          <ArrowLeft size={16} className="mr-2" /> Voltar para Equipe
        </button>
        
        <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm flex items-center gap-6">
          <div className="w-20 h-20 rounded-full bg-primary text-white flex items-center justify-center text-3xl font-bold shadow-md">
             {profile.full_name?.substring(0,2).toUpperCase()}
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{profile.full_name}</h1>
            <div className="flex items-center gap-3 mt-2">
              <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">{profile.area}</span>
              <span className="text-slate-400 text-sm">{profile.role === 'admin' ? 'Administrador' : 'Colaborador'}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><Briefcase size={20} className="text-slate-400" /> Fila de Trabalho</h2>
        {tasksTodo.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-dashed border-slate-300">
            <p className="text-slate-500">Nenhuma tarefa pendente.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-xs border-b border-slate-200">
                <tr>
                  <th className="px-6 py-4 w-1/2">Tarefa</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Prazo</th>
                  <th className="px-6 py-4 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasksTodo.map((task) => (
                  <tr key={task.id} className="hover:bg-slate-50 transition-colors group cursor-pointer" onClick={() => setSelectedTaskId(task.id)}>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-900">{task.title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{task.demands?.title}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wide
                        ${task.status === 'in_progress' ? 'bg-blue-50 text-blue-700' : task.status === 'review' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600'}`}>
                        {task.status === 'in_progress' ? 'Executando' : task.status === 'review' ? 'Revisão' : 'A Fazer'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                       <div className={`flex items-center gap-2 ${task.due_date && new Date(task.due_date) < new Date() ? 'text-red-600 font-bold' : 'text-slate-600'}`}>
                         <Calendar size={14} /> {formatDateUTC(task.due_date)}
                       </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <MoreHorizontal size={18} className="text-slate-400" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedTaskId && (
        <TaskDetailModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} onUpdate={loadData} />
      )}
    </div>
  )
}