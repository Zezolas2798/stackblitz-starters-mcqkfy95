'use client'

import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { 
  X, FileText, CheckCircle2, ListTodo, PieChart, Clock, 
  Layers, ChevronDown, ChevronRight, MessageSquare, Send, User 
} from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { formatDateUTC } from '@/lib/utils'

export function DemandDetailSheet({ demandId, onClose }: { demandId: string, onClose: () => void }) {
  const [activeTab, setActiveTab] = useState<'info' | 'tasks' | 'chat'>('info')
  
  const [demand, setDemand] = useState<any>(null)
  const [groupedTasks, setGroupedTasks] = useState<Record<string, any[]>>({})
  const [metrics, setMetrics] = useState({ total: 0, done: 0, progress: 0 })
  const [loading, setLoading] = useState(true)

  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState('')
  const [currentUser, setCurrentUser] = useState<any>(null)
  const commentsEndRef = useRef<HTMLDivElement>(null)

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      const { data: { user } } = await supabase.auth.getUser()
      setCurrentUser(user)

      const { data: d } = await supabase.from('demands').select('*').eq('id', demandId).single()
      setDemand(d)

      const { data: t } = await supabase
        .from('tasks')
        .select(`
          id, title, status, area, due_date,
          profiles(full_name),
          task_templates ( catalog_options ( catalog_services ( name ) ) )
        `)
        .eq('demand_id', demandId)
        .order('due_date', { ascending: true })
      
      if (t) {
        const total = t.length
        const done = t.filter(x => x.status === 'done').length
        const progress = total > 0 ? Math.round((done / total) * 100) : 0
        setMetrics({ total, done, progress })

        const groups: Record<string, any[]> = {}
        const initialExpandedState: Record<string, boolean> = {}

        t.forEach((task: any) => {
          const serviceName = task.task_templates?.catalog_options?.catalog_services?.name || 'Tarefas Gerais'
          if (!groups[serviceName]) {
            groups[serviceName] = []
            initialExpandedState[serviceName] = true 
          }
          groups[serviceName].push(task)
        })

        setGroupedTasks(groups)
        setExpandedGroups(prev => Object.keys(prev).length === 0 ? initialExpandedState : prev)
      }

      fetchComments()
      setLoading(false)
    }
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandId])

  async function fetchComments() {
    const { data } = await supabase
      .from('demand_comments')
      .select('*, profiles(full_name, avatar_url)')
      .eq('demand_id', demandId)
      .order('created_at', { ascending: true })
    
    setComments(data || [])
    setTimeout(() => commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  async function handleSendComment() {
    if (!newComment.trim()) return

    let authorId = currentUser?.id
    if (!authorId) {
       const { data: fakeUsers } = await supabase.from('profiles').select('id').limit(1)
       if (fakeUsers && fakeUsers.length > 0) authorId = fakeUsers[0].id
    }

    if (!authorId) return alert('Erro: Nenhum usuário identificado.')

    const { error } = await supabase.from('demand_comments').insert({
      demand_id: demandId,
      user_id: authorId,
      content: newComment
    })

    if (!error) {
      setNewComment('')
      fetchComments()
    }
  }

  const toggleGroup = (groupName: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }))
  }

  if (!demand) return null

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={onClose} />
      
      <div className="relative w-full max-w-2xl bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <div className="flex justify-between items-start mb-4">
             <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider">
               {demand.type_demanda || 'Demanda'}
             </span>
             <button onClick={onClose}><X size={20} className="text-slate-400 hover:text-slate-600" /></button>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-1 leading-tight">{demand.title}</h2>
          <p className="text-sm text-slate-500">Solicitante: {demand.requester_name}</p>

          <div className="flex gap-6 mt-6 border-b border-slate-200 overflow-x-auto">
            <button 
              onClick={() => setActiveTab('info')}
              className={`pb-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${activeTab === 'info' ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}
            >
              <PieChart size={16} /> Visão Geral
            </button>
            <button 
              onClick={() => setActiveTab('tasks')}
              className={`pb-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${activeTab === 'tasks' ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}
            >
              <ListTodo size={16} /> Tarefas ({metrics.done}/{metrics.total})
            </button>
            <button 
              onClick={() => setActiveTab('chat')}
              className={`pb-3 text-sm font-medium flex items-center gap-2 border-b-2 transition-colors whitespace-nowrap ${activeTab === 'chat' ? 'border-primary text-primary' : 'border-transparent text-slate-500'}`}
            >
              <MessageSquare size={16} /> Conversa
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-slate-50/30">
          
          {loading ? (
            <div className="text-center py-10 text-slate-400">Carregando...</div>
          ) : (
            <>
              {activeTab === 'info' && (
                <div className="space-y-8 animate-in fade-in duration-300">
                  <div className="bg-slate-900 text-white p-6 rounded-xl shadow-lg">
                     <div className="flex justify-between items-end mb-2">
                        <span className="text-sm font-medium text-slate-300">Progresso Geral</span>
                        <span className="text-2xl font-bold">{metrics.progress}%</span>
                     </div>
                     <div className="w-full bg-slate-700 rounded-full h-2.5">
                        <div className="bg-green-400 h-2.5 rounded-full transition-all duration-1000" style={{ width: `${metrics.progress}%` }}></div>
                     </div>
                     <div className="mt-4 flex gap-4 text-xs text-slate-300">
                        <div className="flex items-center gap-1"><CheckCircle2 size={14} /> {metrics.done} Feitas</div>
                        <div className="flex items-center gap-1"><Clock size={14} /> {metrics.total - metrics.done} Restantes</div>
                     </div>
                  </div>

                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-900 uppercase mb-3 flex items-center gap-2">
                      <FileText size={16}/> Descrição Original
                    </h3>
                    <div className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap">
                      {demand.description || 'Sem descrição.'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                     <div className="p-4 border border-slate-200 bg-white rounded-lg">
                        <div className="text-xs text-slate-400 uppercase font-bold mb-1">Prioridade</div>
                        <div className="font-bold capitalize text-slate-800">{demand.priority}</div>
                     </div>
                     <div className="p-4 border border-slate-200 bg-white rounded-lg">
                        <div className="text-xs text-slate-400 uppercase font-bold mb-1">Entrega</div>
                        <div className="font-bold text-slate-800">
                          {formatDateUTC(demand.deadline_date)}
                        </div>
                     </div>
                  </div>
                </div>
              )}

              {activeTab === 'tasks' && (
                <div className="space-y-4 animate-in fade-in duration-300">
                  {Object.keys(groupedTasks).length === 0 ? (
                     <p className="text-center text-slate-500 py-4">Nenhuma tarefa vinculada.</p>
                  ) : (
                    Object.entries(groupedTasks).map(([serviceName, tasks]) => (
                      <div key={serviceName} className="border border-slate-200 rounded-lg bg-white overflow-hidden shadow-sm">
                        <button 
                          onClick={() => toggleGroup(serviceName)}
                          className="w-full flex items-center justify-between p-4 bg-white hover:bg-slate-50 transition-colors"
                        >
                          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm uppercase tracking-wide">
                            <Layers size={16} className="text-primary" />
                            {serviceName}
                            <span className="text-xs text-slate-400 font-normal ml-2">({tasks.length})</span>
                          </div>
                          {expandedGroups[serviceName] ? <ChevronDown size={16} className="text-slate-400"/> : <ChevronRight size={16} className="text-slate-400"/>}
                        </button>

                        {expandedGroups[serviceName] && (
                          <div className="border-t border-slate-100 bg-slate-50/50 p-2 grid gap-2 animate-in slide-in-from-top-1">
                            {tasks.map((task: any) => (
                              <div key={task.id} className="bg-white p-3 border border-slate-200 rounded-md flex justify-between items-center hover:border-primary/40 transition-colors">
                                 <div>
                                    <div className="font-medium text-slate-900 text-sm">{task.title}</div>
                                    <div className="flex gap-2 text-xs mt-1 items-center">
                                       <span className="bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-medium">
                                         {task.area}
                                       </span>
                                       <span className="text-slate-400 flex items-center gap-1">
                                         <Clock size={10} />
                                         {formatDateUTC(task.due_date)}
                                       </span>
                                       {task.profiles?.full_name && (
                                         <span className="text-slate-400 border-l pl-2 border-slate-200 truncate max-w-[100px]">
                                           {task.profiles.full_name.split(' ')[0]}
                                         </span>
                                       )}
                                    </div>
                                 </div>
                                 <div className={`text-[10px] font-bold uppercase px-2 py-1 rounded border ${
                                   task.status === 'done' 
                                    ? 'bg-green-50 text-green-700 border-green-100' 
                                    : 'bg-slate-50 text-slate-600 border-slate-100'
                                 }`}>
                                    {task.status === 'done' ? 'Feito' : 'And.'}
                                 </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'chat' && (
                <div className="flex flex-col h-full animate-in fade-in duration-300">
                  <div className="flex-1 bg-slate-100 rounded-lg p-4 mb-4 overflow-y-auto custom-scrollbar border border-slate-200 min-h-[400px]">
                     {comments.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                           <MessageSquare size={32} className="mb-2 opacity-20"/>
                           <p>Nenhuma mensagem nesta demanda.</p>
                           <p className="text-xs">Use este espaço para alinhar detalhes do projeto.</p>
                        </div>
                     ) : (
                        <div className="space-y-4">
                           {comments.map(c => (
                             <div key={c.id} className="flex gap-3">
                               <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold shrink-0 border border-indigo-200">
                                  {c.profiles?.full_name?.substring(0,2).toUpperCase() || <User size={14}/>}
                               </div>
                               <div>
                                  <div className="flex items-baseline gap-2 mb-1">
                                     <span className="text-xs font-bold text-slate-700">{c.profiles?.full_name || 'Usuário'}</span>
                                     <span className="text-[10px] text-slate-400">{format(new Date(c.created_at), "dd/MM 'às' HH:mm")}</span>
                                  </div>
                                  <div className="bg-white p-3 rounded-tr-xl rounded-b-xl rounded-tl-none border border-slate-200 shadow-sm text-sm text-slate-700 leading-relaxed">
                                     {c.content}
                                  </div>
                               </div>
                             </div>
                           ))}
                           <div ref={commentsEndRef} />
                        </div>
                     )}
                  </div>

                  <div className="bg-white p-2 border border-slate-200 rounded-lg flex gap-2 shadow-sm sticky bottom-0">
                     <input 
                        type="text" 
                        placeholder="Digite sua mensagem..." 
                        className="flex-1 text-sm outline-none px-2 text-slate-700"
                        value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSendComment()}
                     />
                     <button 
                       onClick={handleSendComment}
                       disabled={!newComment.trim()}
                       className="bg-primary hover:bg-blue-700 text-white p-2 rounded-md transition-colors disabled:opacity-50"
                     >
                        <Send size={18} />
                     </button>
                  </div>
                </div>
              )}

            </>
          )}

        </div>
      </div>
    </div>
  )
}