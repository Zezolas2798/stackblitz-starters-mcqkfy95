'use client'

import { useEffect, useState, useMemo } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { 
  KanbanSquare, List, Filter, User, Briefcase, Calendar as CalendarIcon, 
  Clock, CheckCircle2, MoreHorizontal, LayoutGrid, Layers, 
  ChevronDown, ChevronRight, GripVertical 
} from 'lucide-react'
import { TaskDetailModal } from '@/components/TaskDetailModal'
import { formatDateUTC } from '@/lib/utils'

// Tipos
type Task = {
  id: string
  title: string
  status: string
  priority: string
  due_date: string | null
  area: string
  assignee_id: string | null
  demands: { title: string } | null
  profiles: { full_name: string } | null
}

type ViewMode = 'kanban' | 'list' | 'calendar'
type GroupMode = 'none' | 'demand' | 'priority'

const STATUS_COLUMNS = [
  { id: 'todo', label: 'A Fazer', color: 'bg-slate-100 border-slate-200' },
  { id: 'in_progress', label: 'Em Andamento', color: 'bg-blue-50 border-blue-100' },
  { id: 'review', label: 'Revisão', color: 'bg-amber-50 border-amber-100' },
  { id: 'done', label: 'Concluído', color: 'bg-green-50 border-green-100' }
]

export default function ProjectsPage() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [userRole, setUserRole] = useState<string>('user')
  
  // Preferências
  const [viewMode, setViewMode] = useState<ViewMode>('kanban')
  const [groupBy, setGroupBy] = useState<GroupMode>('demand') // Padrão: Agrupar por demanda
  const [showAll, setShowAll] = useState(false)
  
  // Filtros Admin
  const [filterResponsible, setFilterResponsible] = useState('all')
  const [profilesList, setProfilesList] = useState<any[]>([])

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)

  // Estados de Controle Visual (Accordion e Drag&Drop)
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const [dragOverCol, setDragOverCol] = useState<string | null>(null) // ID da coluna sendo sobrevoada (ex: 'todo-ProjetoA')

  // Inicialização
  useEffect(() => {
    async function init() {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setCurrentUser(user)
        
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        if (profile) {
          setUserRole(profile.role)
          if (profile.role === 'admin' || profile.role === 'manager') {
             const { data: allProfiles } = await supabase.from('profiles').select('id, full_name')
             setProfilesList(allProfiles || [])
             setShowAll(true)
          }
        }

        const { data: prefs } = await supabase.from('user_preferences').select('*').eq('user_id', user.id).single()
        if (prefs) {
          if (prefs.view_mode) setViewMode(prefs.view_mode as ViewMode)
          if (prefs.group_by) setGroupBy(prefs.group_by as GroupMode)
        }
      }
      fetchTasks()
    }
    init()
  }, [])

  const savePreference = async (field: string, value: string) => {
    if (field === 'view_mode') setViewMode(value as ViewMode)
    if (field === 'group_by') setGroupBy(value as GroupMode)
    
    if (currentUser) {
      await supabase.from('user_preferences').upsert({
        user_id: currentUser.id,
        [field]: value,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' })
    }
  }

  async function fetchTasks() {
    setLoading(true)
    const { data } = await supabase
      .from('tasks')
      .select(`*, demands ( title ), profiles ( id, full_name )`)
      .order('due_date', { ascending: true })
    setTasks(data || [])
    setLoading(false)
  }

  // --- MOVIMENTAÇÃO (DRAG AND DROP) ---
  async function moveTask(taskId: string, newStatus: string) {
    // Otimista
    const oldTasks = [...tasks]
    setTasks(curr => curr.map(t => t.id === taskId ? { ...t, status: newStatus as any } : t))
    
    const { error } = await supabase.from('tasks').update({ status: newStatus }).eq('id', taskId)
    if(error) {
      alert("Erro ao mover tarefa")
      setTasks(oldTasks)
    }
  }

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId)
    // Efeito visual no cursor (opcional, o navegador já faz um ghost)
  }

  const handleDragOver = (e: React.DragEvent, colId: string) => {
    e.preventDefault() // Necessário para permitir o drop
    setDragOverCol(colId)
  }

  const handleDrop = async (e: React.DragEvent, statusId: string) => {
    e.preventDefault()
    if (draggedTaskId) {
      await moveTask(draggedTaskId, statusId)
    }
    setDraggedTaskId(null)
    setDragOverCol(null)
  }

  // --- LÓGICA DE FILTRAGEM E AGRUPAMENTO ---
  const filteredTasks = useMemo(() => {
    let result = tasks
    if (!showAll && currentUser) {
      result = result.filter(t => t.assignee_id === currentUser.id)
    }
    if (showAll && filterResponsible !== 'all') {
      result = result.filter(t => 
        filterResponsible === 'unassigned' ? !t.assignee_id : t.assignee_id === filterResponsible
      )
    }
    return result
  }, [tasks, showAll, currentUser, filterResponsible])

  const groupedData = useMemo(() => {
    if (groupBy === 'none') return { 'Todas': filteredTasks }
    
    const groups: Record<string, Task[]> = {}
    filteredTasks.forEach(task => {
      let key = 'Outros'
      if (groupBy === 'demand') key = task.demands?.title || 'Sem Projeto'
      if (groupBy === 'priority') key = task.priority
      if (!groups[key]) groups[key] = []
      groups[key].push(task)
    })
    
    // Inicializa todos os grupos como abertos se for a primeira carga
    // (Poderia usar um useEffect para isso, mas aqui simplificamos)
    return groups
  }, [filteredTasks, groupBy])

  // Garante que novos grupos apareçam abertos por padrão
  useEffect(() => {
    const keys = Object.keys(groupedData)
    setExpandedGroups(prev => {
      const next = { ...prev }
      keys.forEach(k => {
        if (next[k] === undefined) next[k] = true
      })
      return next
    })
  }, [groupedData])

  const toggleGroup = (groupName: string) => {
    setExpandedGroups(prev => ({ ...prev, [groupName]: !prev[groupName] }))
  }

  if (loading) return <div className="p-8 text-center text-slate-400">Carregando tarefas...</div>

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      
      {/* HEADER & CONTROLES */}
      <div className="mb-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              Tarefas
              <span className="bg-slate-100 text-slate-500 text-xs px-2 py-1 rounded-full font-normal">
                {filteredTasks.length}
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 bg-white p-2 rounded-lg border border-slate-200 shadow-sm">
            {(userRole === 'admin' || userRole === 'manager') && (
              <>
                <button 
                  onClick={() => setShowAll(!showAll)}
                  className={`text-xs font-bold px-3 py-1.5 rounded-md border transition-colors ${
                    showAll ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {showAll ? 'Visão Global' : 'Apenas Minhas'}
                </button>
                {showAll && (
                  <select 
                    className="text-xs border border-slate-200 rounded-md py-1.5 px-2 bg-slate-50 max-w-[150px]"
                    value={filterResponsible}
                    onChange={(e) => setFilterResponsible(e.target.value)}
                  >
                    <option value="all">Todos Responsáveis</option>
                    <option value="unassigned">Sem Responsável</option>
                    {profilesList.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
                  </select>
                )}
                <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block"></div>
              </>
            )}

            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <Layers size={14} />
              <select 
                className="bg-transparent outline-none cursor-pointer hover:text-slate-900"
                value={groupBy}
                onChange={(e) => savePreference('group_by', e.target.value)}
              >
                <option value="none">Sem Agrupamento</option>
                <option value="demand">Por Demanda</option>
                <option value="priority">Por Prioridade</option>
              </select>
            </div>

            <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block"></div>

            <div className="flex bg-slate-100 p-1 rounded-md">
              <button onClick={() => savePreference('view_mode', 'kanban')} className={`p-1.5 rounded ${viewMode === 'kanban' ? 'bg-white shadow text-primary' : 'text-slate-400'}`}><LayoutGrid size={16} /></button>
              <button onClick={() => savePreference('view_mode', 'list')} className={`p-1.5 rounded ${viewMode === 'list' ? 'bg-white shadow text-primary' : 'text-slate-400'}`}><List size={16} /></button>
              <button onClick={() => savePreference('view_mode', 'calendar')} className={`p-1.5 rounded ${viewMode === 'calendar' ? 'bg-white shadow text-primary' : 'text-slate-400'}`}><CalendarIcon size={16} /></button>
            </div>
          </div>
        </div>
      </div>

      {/* ÁREA DE CONTEÚDO */}
      <div className="flex-1 overflow-hidden bg-slate-50/50 rounded-xl border border-slate-200">
        
        {/* === VISÃO KANBAN COM DRAG & DROP & ACCORDION === */}
        {viewMode === 'kanban' && (
          <div className="h-full overflow-y-auto custom-scrollbar p-4 space-y-6">
            {Object.entries(groupedData).map(([groupName, groupTasks]) => (
              <div key={groupName} className="space-y-2">
                
                {/* Cabeçalho da Raia (Accordion) */}
                {groupBy !== 'none' && (
                  <button 
                    onClick={() => toggleGroup(groupName)}
                    className="flex items-center gap-2 w-full text-left group hover:bg-slate-100 p-1 rounded transition-colors"
                  >
                    {expandedGroups[groupName] ? <ChevronDown size={16} className="text-slate-400"/> : <ChevronRight size={16} className="text-slate-400"/>}
                    <span className="bg-slate-200 text-slate-700 px-2 py-1 rounded text-xs font-bold uppercase tracking-wide">
                      {groupBy === 'priority' ? `Prioridade: ${groupName}` : groupName}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">({groupTasks.length})</span>
                    <div className="h-px bg-slate-200 flex-1 group-hover:bg-slate-300 transition-colors"></div>
                  </button>
                )}

                {/* Colunas de Status (Só mostra se expandido) */}
                {(expandedGroups[groupName] || groupBy === 'none') && (
                  <div className="flex gap-4 overflow-x-auto pb-4 pl-2">
                    {STATUS_COLUMNS.map(col => {
                      const tasksInCol = groupTasks.filter(t => t.status === col.id)
                      const dropId = `${groupName}-${col.id}` // ID único para a área de drop
                      const isOver = dragOverCol === dropId

                      return (
                        <div 
                          key={col.id} 
                          className={`flex-none w-[280px] flex flex-col rounded-lg transition-colors ${isOver ? 'bg-blue-50 ring-2 ring-blue-200' : ''}`}
                          onDragOver={(e) => handleDragOver(e, dropId)}
                          onDrop={(e) => handleDrop(e, col.id)}
                          onDragLeave={() => setDragOverCol(null)}
                        >
                          {/* Header da Coluna */}
                          <div className={`p-2 rounded-t-lg border-t border-x ${col.color} text-xs font-bold text-slate-600 flex justify-between`}>
                            {col.label} <span className="bg-white/50 px-1.5 rounded">{tasksInCol.length}</span>
                          </div>
                          
                          {/* Corpo da Coluna (Drop Zone) */}
                          <div className="bg-slate-100/50 border-x border-b border-slate-200 p-2 space-y-2 rounded-b-lg min-h-[80px]">
                            {tasksInCol.map(task => (
                              <div 
                                key={task.id} 
                                draggable
                                onDragStart={(e) => handleDragStart(e, task.id)}
                                onClick={() => setSelectedTaskId(task.id)}
                                className={`bg-white p-3 rounded shadow-sm border border-slate-200 hover:shadow-md cursor-grab active:cursor-grabbing group 
                                  ${draggedTaskId === task.id ? 'opacity-50 border-dashed border-slate-400' : ''}`}
                              >
                                <div className="flex justify-between mb-1">
                                  <div className="flex items-center gap-1">
                                    <GripVertical size={10} className="text-slate-300"/>
                                    <span className="text-[10px] font-bold uppercase bg-slate-100 text-slate-500 px-1 rounded">{task.area}</span>
                                  </div>
                                  
                                  {/* Dropdown de Backup (para mobile ou sem drag) */}
                                  <div onClick={e => e.stopPropagation()} className="md:hidden">
                                     <select 
                                        className="text-[10px] bg-transparent text-slate-400 outline-none"
                                        value={task.status}
                                        onChange={e => moveTask(task.id, e.target.value)}
                                     >
                                       <option value="todo">A Fazer</option>
                                       <option value="in_progress">Fazendo</option>
                                       <option value="review">Revisão</option>
                                       <option value="done">Feito</option>
                                     </select>
                                  </div>
                                </div>
                                <div className="text-sm font-medium text-slate-800 leading-tight mb-2">{task.title}</div>
                                <div className="flex items-center justify-between text-xs text-slate-400">
                                   <div className="flex items-center gap-1"><Briefcase size={10}/> <span className="truncate max-w-[80px]">{task.demands?.title}</span></div>
                                   {task.due_date && <span className={new Date(task.due_date) < new Date() && task.status !== 'done' ? 'text-red-500 font-bold' : ''}>{format(new Date(task.due_date), 'dd/MM')}</span>}
                                </div>
                              </div>
                            ))}
                            {tasksInCol.length === 0 && (
                              <div className="h-full flex items-center justify-center pt-4 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                <span className="text-[10px] text-slate-300">Solte aqui</span>
                              </div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* MODO LISTA */}
        {viewMode === 'list' && (
          <div className="h-full overflow-y-auto custom-scrollbar bg-white">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-xs sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-4 py-3">Tarefa</th>
                  <th className="px-4 py-3">Projeto</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Prioridade</th>
                  <th className="px-4 py-3">Prazo</th>
                  {showAll && <th className="px-4 py-3">Resp.</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTasks.map((task) => (
                  <tr key={task.id} onClick={() => setSelectedTaskId(task.id)} className="hover:bg-slate-50 cursor-pointer transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-900">{task.title}</td>
                    <td className="px-4 py-3 text-slate-500">{task.demands?.title || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase 
                        ${task.status === 'done' ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
                        {STATUS_COLUMNS.find(c => c.id === task.status)?.label || task.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 capitalize">{task.priority}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDateUTC(task.due_date)}</td>
                    {showAll && <td className="px-4 py-3 text-xs">{task.profiles?.full_name?.split(' ')[0] || '-'}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* MODO CALENDÁRIO */}
        {viewMode === 'calendar' && (
          <CalendarView tasks={filteredTasks} onTaskClick={setSelectedTaskId} />
        )}

      </div>

      {selectedTaskId && (
        <TaskDetailModal taskId={selectedTaskId} onClose={() => setSelectedTaskId(null)} onUpdate={fetchTasks} />
      )}
    </div>
  )
}

function CalendarView({ tasks, onTaskClick }: { tasks: Task[], onTaskClick: (id: string) => void }) {
  const today = new Date()
  const days = eachDayOfInterval({ start: startOfMonth(today), end: endOfMonth(today) })
  const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

  return (
    <div className="h-full flex flex-col bg-white overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-200">
        {weekDays.map(d => <div key={d} className="p-2 text-center text-xs font-bold text-slate-500 uppercase">{d}</div>)}
      </div>
      <div className="flex-1 grid grid-cols-7 auto-rows-fr overflow-y-auto">
        {days.map((day) => {
          const dayTasks = tasks.filter(t => t.due_date && isSameDay(new Date(t.due_date), day))
          return (
            <div key={day.toISOString()} className={`border-b border-r border-slate-100 p-2 min-h-[100px] hover:bg-slate-50 transition-colors ${isToday(day) ? 'bg-blue-50/30' : ''}`}>
              <div className={`text-right text-xs mb-1 ${isToday(day) ? 'font-bold text-blue-600' : 'text-slate-400'}`}>{format(day, 'd')}</div>
              <div className="space-y-1">
                {dayTasks.map(t => (
                  <div key={t.id} onClick={() => onTaskClick(t.id)} className={`text-[10px] p-1 rounded border truncate cursor-pointer ${t.status === 'done' ? 'bg-green-50 border-green-100 text-green-700 line-through opacity-60' : 'bg-white border-slate-200 shadow-sm text-slate-700'}`} title={t.title}>
                    {t.title}
                  </div>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}