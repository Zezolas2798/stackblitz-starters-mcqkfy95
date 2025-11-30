'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { MoreHorizontal, Calendar, Briefcase, GripVertical, Plus } from 'lucide-react'
import { DemandDetailSheet } from '@/components/DemandDetailSheet'
import { NewProjectModal } from '@/components/NewProjectModal'
import { formatDateUTC } from '@/lib/utils'

export default function DynamicBoardPage({ params }: { params: { id: string } }) {
  const workflowId = params.id
  
  const [workflowName, setWorkflowName] = useState('')
  const [stages, setStages] = useState<any[]>([])
  const [demands, setDemands] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  const [selectedDemandId, setSelectedDemandId] = useState<string | null>(null)
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false)
  
  const [draggedDemandId, setDraggedDemandId] = useState<string | null>(null)
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null)

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workflowId])

  async function fetchData() {
    setLoading(true)
    const { data: wf } = await supabase.from('workflows').select('name').eq('id', workflowId).single()
    if (wf) setWorkflowName(wf.name)

    const { data: stagesData } = await supabase.from('demand_stages').select('*').eq('workflow_id', workflowId).order('position')
    const { data: demandsData } = await supabase.from('demands').select('*').eq('workflow_id', workflowId).neq('status', 'pending')
    
    setStages(stagesData || [])
    setDemands(demandsData || [])
    setLoading(false)
  }

  async function moveDemand(demandId: string, newStageId: string) {
    const oldDemands = [...demands]
    setDemands(curr => curr.map(d => d.id === demandId ? { ...d, stage_id: newStageId } : d))
    const { error } = await supabase.from('demands').update({ stage_id: newStageId }).eq('id', demandId)
    if (error) { alert('Erro ao mover'); setDemands(oldDemands) }
  }

  const handleDragStart = (id: string) => setDraggedDemandId(id)
  const handleDragOver = (e: React.DragEvent, stageId: string) => { e.preventDefault(); setDragOverStageId(stageId) }
  const handleDrop = async (stageId: string) => {
    if (draggedDemandId) await moveDemand(draggedDemandId, stageId)
    setDraggedDemandId(null); setDragOverStageId(null)
  }

  if (loading) return <div className="p-8 text-center text-slate-400">Carregando quadro...</div>

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{workflowName}</h1>
          <p className="text-slate-500">Fluxo de trabalho personalizado.</p>
        </div>
        
        <button 
          onClick={() => setIsNewProjectOpen(true)}
          className="bg-slate-900 hover:bg-primary text-white px-4 py-2.5 rounded-lg text-sm font-bold flex items-center gap-2 transition-all shadow-sm"
        >
          <Plus size={18} /> Novo Card
        </button>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden pb-4">
        {stages.length === 0 ? (
           <div className="flex flex-col h-full items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
              <p>Este fluxo ainda não tem colunas.</p>
              {/* CORREÇÃO DO ERRO > AQUI: */}
              <p className="text-xs">Vá em Configurações &gt; Workflow para adicionar etapas.</p>
           </div>
        ) : (
          <div className="flex h-full gap-6 min-w-[1000px]">
            {stages.map(stage => {
              const columnDemands = demands.filter(d => d.stage_id === stage.id)
              const isOver = dragOverStageId === stage.id

              return (
                <div 
                  key={stage.id} 
                  className={`flex-1 flex flex-col min-w-[300px] max-w-[350px] transition-colors rounded-lg ${isOver ? 'bg-blue-50 ring-2 ring-blue-200' : ''}`}
                  onDragOver={(e) => handleDragOver(e, stage.id)}
                  onDrop={() => handleDrop(stage.id)}
                  onDragLeave={() => setDragOverStageId(null)}
                >
                  <div className={`p-3 rounded-t-lg border-t border-x ${stage.color || 'bg-slate-100'} border-slate-200 flex justify-between items-center`}>
                    <h3 className="font-bold text-slate-700 text-sm uppercase">{stage.name}</h3>
                    <span className="bg-white/60 px-2 rounded text-xs font-bold text-slate-600">{columnDemands.length}</span>
                  </div>

                  <div className="flex-1 bg-slate-50/50 border-x border-b border-slate-200 p-2 space-y-3 overflow-y-auto custom-scrollbar rounded-b-lg">
                    {columnDemands.map(demand => (
                      <div 
                        key={demand.id} 
                        className={`bg-white p-4 rounded-lg shadow-sm border border-slate-200 hover:shadow-md transition-all cursor-grab active:cursor-grabbing group relative ${draggedDemandId === demand.id ? 'opacity-50 border-dashed border-slate-400' : ''}`}
                        draggable
                        onDragStart={() => handleDragStart(demand.id)}
                        onClick={() => setSelectedDemandId(demand.id)}
                      >
                        <div className="absolute top-3 right-3 z-10" onClick={e => e.stopPropagation()}>
                           <div className="relative group/menu">
                              <MoreHorizontal size={16} className="text-slate-300 hover:text-primary cursor-pointer" />
                              <select 
                                 className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                                 value={demand.stage_id}
                                 onChange={(e) => moveDemand(demand.id, e.target.value)}
                               >
                                 {stages.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                               </select>
                           </div>
                        </div>

                        <div className="mb-2 flex items-center gap-2">
                          <GripVertical size={12} className="text-slate-300" />
                          <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                            {demand.type_demanda || 'Card'}
                          </span>
                        </div>
                        
                        <h4 className="font-bold text-slate-800 leading-tight mb-2 pr-6">{demand.title}</h4>
                        
                        <div className="flex items-center gap-4 text-xs text-slate-500">
                           <div className="flex items-center gap-1">
                              <Briefcase size={12}/> {demand.requester_name?.split(' ')[0] || 'Interno'}
                           </div>
                           <div className={`flex items-center gap-1 ${demand.deadline_date && new Date(demand.deadline_date) < new Date() ? 'text-red-500 font-bold' : ''}`}>
                              <Calendar size={12}/> {formatDateUTC(demand.deadline_date)}
                           </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {selectedDemandId && (
        <DemandDetailSheet demandId={selectedDemandId} onClose={() => setSelectedDemandId(null)} />
      )}

      {isNewProjectOpen && (
        <NewProjectModal onClose={() => setIsNewProjectOpen(false)} onSuccess={fetchData} />
      )}
    </div>
  )
}