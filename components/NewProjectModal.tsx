'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { X, Plus, Trash2, Save, User, Briefcase, Layers } from 'lucide-react'

export function NewProjectModal({ onClose, onSuccess }: { onClose: () => void, onSuccess: () => void }) {
  const [loading, setLoading] = useState(false)
  
  // Dados Básicos
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [deadline, setDeadline] = useState('')
  const [priority, setPriority] = useState('medium')
  
  // Seletores
  const [workflows, setWorkflows] = useState<any[]>([])
  const [selectedWorkflowId, setSelectedWorkflowId] = useState('')
  
  const [profiles, setProfiles] = useState<any[]>([])

  // Lista de Tarefas Manuais
  const [tasks, setTasks] = useState<{ title: string, assignee_id: string, area: string }[]>([
    { title: '', assignee_id: '', area: 'Geral' } // Começa com uma linha vazia
  ])

  // Carga Inicial
  useEffect(() => {
    async function loadOptions() {
      const { data: wf } = await supabase.from('workflows').select('*').order('name')
      const { data: pr } = await supabase.from('profiles').select('id, full_name, area').order('full_name')
      
      setWorkflows(wf || [])
      if(wf && wf.length > 0) setSelectedWorkflowId(wf[0].id)
      
      setProfiles(pr || [])
    }
    loadOptions()
  }, [])

  // Manipulação das Tarefas
  const addTaskRow = () => setTasks([...tasks, { title: '', assignee_id: '', area: 'Geral' }])
  
  const removeTaskRow = (index: number) => {
    const newTasks = [...tasks]
    newTasks.splice(index, 1)
    setTasks(newTasks)
  }

  const updateTask = (index: number, field: string, value: string) => {
    const newTasks = [...tasks]
    // @ts-ignore
    newTasks[index][field] = value
    
    // Se selecionou um usuário, preenche a área automaticamente
    if (field === 'assignee_id') {
      const user = profiles.find(p => p.id === value)
      if (user) newTasks[index].area = user.area
    }
    setTasks(newTasks)
  }

  // --- SALVAR TUDO ---
  const handleCreate = async () => {
    if (!title || !selectedWorkflowId) return alert("Preencha o título e o fluxo.")
    setLoading(true)

    try {
      // 1. Criar a Demanda (Já Aprovada e com Workflow definido)
      // Buscamos o primeiro estágio desse workflow para setar o stage_id inicial
      const { data: stages } = await supabase
        .from('demand_stages')
        .select('id')
        .eq('workflow_id', selectedWorkflowId)
        .order('position')
        .limit(1)
      
      const firstStageId = stages && stages.length > 0 ? stages[0].id : null

      const { data: newDemand, error: demandError } = await supabase
        .from('demands')
        .insert({
          title,
          description,
          deadline_date: deadline ? new Date(deadline).toISOString() : null,
          priority,
          status: 'approved', // PULA A TRIAGEM
          workflow_id: selectedWorkflowId,
          stage_id: firstStageId,
          type_demanda: 'Projeto Interno', // Tag padrão
          requester_name: 'Interno (Admin)'
        })
        .select()
        .single()

      if (demandError) throw demandError

      // 2. Criar as Tarefas Manuais
      const validTasks = tasks.filter(t => t.title.trim() !== '')
      
      if (validTasks.length > 0) {
        const tasksToInsert = validTasks.map(t => ({
          demand_id: newDemand.id,
          title: t.title,
          area: t.area,
          assignee_id: t.assignee_id || null,
          status: 'todo',
          due_date: deadline ? new Date(deadline).toISOString() : null
        }))

        const { error: tasksError } = await supabase.from('tasks').insert(tasksToInsert)
        if (tasksError) throw tasksError
      }

      alert("Projeto criado com sucesso!")
      onSuccess()
      onClose()

    } catch (error: any) {
      console.error(error)
      alert("Erro ao criar: " + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Plus className="text-primary" /> Novo Projeto Interno
          </h2>
          <button onClick={onClose}><X className="text-slate-400 hover:text-slate-600" /></button>
        </div>

        {/* Body Scrollável */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-6 flex-1">
          
          {/* Dados Gerais */}
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Nome do Projeto</label>
              <input 
                className="w-full border rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
                placeholder="Ex: Campanha de Endomarketing"
                value={title} onChange={e => setTitle(e.target.value)}
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Workflow (Fluxo)</label>
              <select 
                className="w-full border rounded-lg p-2.5 text-sm bg-white"
                value={selectedWorkflowId} onChange={e => setSelectedWorkflowId(e.target.value)}
              >
                {workflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Prazo Final</label>
              <input 
                type="date" 
                className="w-full border rounded-lg p-2.5 text-sm"
                value={deadline} onChange={e => setDeadline(e.target.value)}
              />
            </div>

            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Descrição</label>
              <textarea 
                className="w-full border rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-primary outline-none"
                rows={2}
                placeholder="Detalhes do projeto..."
                value={description} onChange={e => setDescription(e.target.value)}
              />
            </div>
          </div>

          <hr className="border-slate-100" />

          {/* Tarefas Rápidas */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <label className="block text-xs font-bold text-slate-500 uppercase">Lista de Tarefas Iniciais</label>
              <button onClick={addTaskRow} className="text-xs text-primary font-bold hover:underline flex items-center gap-1">
                <Plus size={12}/> Adicionar Linha
              </button>
            </div>

            <div className="space-y-2">
              {tasks.map((task, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input 
                    placeholder="O que fazer?" 
                    className="flex-1 border rounded p-2 text-sm"
                    value={task.title} onChange={e => updateTask(idx, 'title', e.target.value)}
                  />
                  <select 
                    className="w-40 border rounded p-2 text-sm bg-white"
                    value={task.assignee_id} onChange={e => updateTask(idx, 'assignee_id', e.target.value)}
                  >
                    <option value="">Sem resp.</option>
                    {profiles.map(p => <option key={p.id} value={p.id}>{p.full_name.split(' ')[0]}</option>)}
                  </select>
                  <button onClick={() => removeTaskRow(idx)} className="text-slate-300 hover:text-red-500 p-1">
                    <Trash2 size={16}/>
                  </button>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
          <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">
            Cancelar
          </button>
          <button 
            onClick={handleCreate} 
            disabled={loading}
            className="bg-slate-900 text-white px-6 py-2 rounded-lg text-sm font-bold hover:bg-primary transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Criando...' : <><Save size={16}/> Criar Projeto</>}
          </button>
        </div>

      </div>
    </div>
  )
}