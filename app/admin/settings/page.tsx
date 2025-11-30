'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { 
  Users, Layers, KanbanSquare, Plus, Trash2, Edit2, Save, XCircle,
  ChevronRight, ChevronDown, GripVertical, ChevronUp, X 
} from 'lucide-react'

// --- COMPONENTE PRINCIPAL ---
export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('users')
  
  return (
    <div className="space-y-6 pb-20">
      <h1 className="text-3xl font-bold text-slate-900">Configurações do Sistema</h1>

      {/* Navegação por Abas */}
      <div className="flex gap-1 bg-slate-100 p-1 rounded-lg w-fit">
        <TabButton id="users" label="Colaboradores" icon={Users} active={activeTab} set={setActiveTab} />
        <TabButton id="catalog" label="Catálogo de Serviços" icon={Layers} active={activeTab} set={setActiveTab} />
        <TabButton id="workflow" label="Workflow de Demandas" icon={KanbanSquare} active={activeTab} set={setActiveTab} />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm min-h-[500px] p-6">
        {activeTab === 'users' && <UsersSettings />}
        {activeTab === 'catalog' && <CatalogSettings />}
        {activeTab === 'workflow' && <WorkflowSettings />}
      </div>
    </div>
  )
}

function TabButton({ id, label, icon: Icon, active, set }: any) {
  return (
    <button 
      onClick={() => set(id)}
      className={`px-4 py-2 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${
        active === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
      }`}
    >
      <Icon size={16} /> {label}
    </button>
  )
}

// --- 1. CONFIGURAÇÃO DE USUÁRIOS (COM EDIÇÃO) ---
function UsersSettings() {
  const [users, setUsers] = useState<any[]>([])
  // Estado para controlar o formulário
  const [formData, setFormData] = useState({ name: '', email: '', area: 'Indefinido', role: 'user' })
  // Estado para saber se estamos editando alguém (guarda o ID)
  const [editingId, setEditingId] = useState<string | null>(null)

  useEffect(() => { fetchUsers() }, [])

  async function fetchUsers() {
    const { data } = await supabase.from('profiles').select('*').order('full_name')
    setUsers(data || [])
  }

  // Prepara o formulário para edição
  function startEdit(user: any) {
    setEditingId(user.id)
    setFormData({
      name: user.full_name,
      email: user.email,
      area: user.area || 'Indefinido',
      role: user.role || 'user'
    })
  }

  // Cancela a edição e limpa o formulário
  function cancelEdit() {
    setEditingId(null)
    setFormData({ name: '', email: '', area: 'Indefinido', role: 'user' })
  }

  async function handleSubmit() {
    if (!formData.name || !formData.email) return alert('Preencha nome e e-mail')

    if (editingId) {
      // --- MODO EDIÇÃO ---
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: formData.name,
          email: formData.email,
          area: formData.area,
          role: formData.role
        })
        .eq('id', editingId)

      if (error) alert('Erro ao atualizar: ' + error.message)
      else {
        alert('Usuário atualizado com sucesso!')
        cancelEdit() // Sai do modo edição
        fetchUsers() // Recarrega lista
      }

    } else {
      // --- MODO CRIAÇÃO ---
      const { error } = await supabase.from('profiles').insert({
        id: crypto.randomUUID(), 
        full_name: formData.name,
        email: formData.email,
        area: formData.area,
        role: formData.role
      })

      if (error) alert('Erro ao adicionar: ' + error.message)
      else {
        setFormData({ name: '', email: '', area: 'Indefinido', role: 'user' })
        fetchUsers()
      }
    }
  }

  async function handleDelete(id: string) {
    if(!confirm('Tem certeza? Isso apagará o histórico deste usuário.')) return
    await supabase.from('profiles').delete().eq('id', id)
    fetchUsers()
  }

  return (
    <div className="space-y-6">
      {/* Formulário Inteligente (Criação/Edição) */}
      <div className={`p-4 rounded-lg border grid grid-cols-1 md:grid-cols-5 gap-3 items-end transition-colors ${editingId ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-200'}`}>
        <div className="md:col-span-1">
          <label className="text-xs font-bold text-slate-500 uppercase">Nome</label>
          <input type="text" className="w-full p-2 border rounded text-sm" placeholder="Ex: João Silva" 
            value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
        </div>
        <div className="md:col-span-1">
          <label className="text-xs font-bold text-slate-500 uppercase">E-mail</label>
          <input type="email" className="w-full p-2 border rounded text-sm" placeholder="joao@empresa.com" 
            value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} />
        </div>
        <div className="md:col-span-1">
          <label className="text-xs font-bold text-slate-500 uppercase">Área</label>
          <select className="w-full p-2 border rounded text-sm bg-white" 
            value={formData.area} onChange={e => setFormData({...formData, area: e.target.value})}>
             <option value="Indefinido">Indefinido</option>
             <option value="Jornalismo">Jornalismo</option>
             <option value="Produção">Produção</option>
             <option value="Webdesign">Webdesign</option>
             <option value="Fotografia">Fotografia</option>
             <option value="Gerente de Projetos">Gerente</option>
          </select>
        </div>
        <div className="md:col-span-1">
          <label className="text-xs font-bold text-slate-500 uppercase">Função</label>
          <select className="w-full p-2 border rounded text-sm bg-white"
             value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
             <option value="user">Colaborador</option>
             <option value="manager">Gestor</option>
             <option value="admin">Admin</option>
          </select>
        </div>
        
        <div className="flex gap-2">
          {editingId && (
            <button onClick={cancelEdit} className="bg-white border border-slate-300 text-slate-600 p-2 rounded text-sm font-bold hover:bg-slate-50 transition-colors" title="Cancelar Edição">
              <XCircle size={16} />
            </button>
          )}
          
          <button 
            onClick={handleSubmit} 
            className={`flex-1 p-2 rounded text-sm font-bold transition-colors flex justify-center items-center gap-2 text-white
              ${editingId ? 'bg-amber-600 hover:bg-amber-700' : 'bg-slate-900 hover:bg-primary'}
            `}
          >
            {editingId ? <><Save size={16}/> Salvar</> : <><Plus size={16}/> Adicionar</>}
          </button>
        </div>
      </div>

      {/* Lista */}
      <div className="border rounded-lg overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 uppercase text-xs">
            <tr>
              <th className="px-4 py-3">Nome</th>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Área</th>
              <th className="px-4 py-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map(u => (
              <tr key={u.id} className={`transition-colors ${editingId === u.id ? 'bg-amber-50' : 'hover:bg-slate-50'}`}>
                <td className="px-4 py-3 font-medium">{u.full_name}</td>
                <td className="px-4 py-3 text-slate-500">{u.email || '-'}</td>
                <td className="px-4 py-3"><span className="bg-slate-100 px-2 py-1 rounded text-xs text-slate-600 font-medium">{u.area}</span></td>
                <td className="px-4 py-3 text-right flex justify-end gap-2">
                  <button 
                    onClick={() => startEdit(u)} 
                    className="text-blue-400 hover:text-blue-600 p-1 rounded hover:bg-blue-50 transition-colors"
                    title="Editar Usuário"
                  >
                    <Edit2 size={16}/>
                  </button>
                  <button 
                    onClick={() => handleDelete(u.id)} 
                    className="text-red-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors"
                    title="Excluir Usuário"
                  >
                    <Trash2 size={16}/>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// --- 2. CONFIGURAÇÃO DE CATÁLOGO ---
function CatalogSettings() {
  const [types, setTypes] = useState<any[]>([])
  const [expandedType, setExpandedType] = useState<string | null>(null)
  const [expandedService, setExpandedService] = useState<string | null>(null)
  const [expandedOption, setExpandedOption] = useState<string | null>(null)

  const [newType, setNewType] = useState('')
  const [newService, setNewService] = useState('')
  const [newOption, setNewOption] = useState('')
  const [newTask, setNewTask] = useState({ title: '', area: 'Jornalismo' })

  useEffect(() => { fetchCatalog() }, [])

  async function fetchCatalog() {
    const { data } = await supabase
      .from('catalog_types')
      .select(`
        *, 
        catalog_services (
          *, 
          catalog_options (
            *, 
            task_templates (*)
          )
        )
      `)
      .order('name')
    setTypes(data || [])
  }

  async function addType() {
    if (!newType) return
    const { error } = await supabase.from('catalog_types').insert({ name: newType })
    if (error) alert('Erro ao criar categoria: ' + error.message)
    else { setNewType(''); fetchCatalog() }
  }

  async function addService(typeId: string) {
    if (!newService) return
    await supabase.from('catalog_services').insert({ type_id: typeId, name: newService })
    setNewService(''); fetchCatalog()
  }
  async function addOption(serviceId: string) {
    if (!newOption) return
    await supabase.from('catalog_options').insert({ service_id: serviceId, name: newOption })
    setNewOption(''); fetchCatalog()
  }
  async function addTask(optionId: string) {
    if (!newTask.title) return
    await supabase.from('task_templates').insert({ 
      option_id: optionId, 
      title: newTask.title, 
      default_area: newTask.area,
      description: 'Tarefa padrão gerada via painel'
    })
    setNewTask({ title: '', area: 'Jornalismo' }); fetchCatalog()
  }

  async function deleteItem(table: string, id: string) {
    if(!confirm('ATENÇÃO: Apagar este item excluirá TODOS os sub-itens vinculados a ele (Serviços, Opções, Tarefas). Continuar?')) return
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) alert('Erro ao apagar: ' + error.message)
    else fetchCatalog()
  }

  return (
    <div className="space-y-6">
      
      <div className="bg-slate-100 p-4 rounded-lg border border-slate-200 flex gap-2 items-center">
         <div className="bg-white p-2 rounded-full text-slate-500 shadow-sm"><Layers size={20}/></div>
         <input 
            placeholder="Nova Categoria Global (ex: Marketing)" 
            className="flex-1 border p-2 rounded text-sm focus:ring-2 focus:ring-primary outline-none"
            value={newType} onChange={e => setNewType(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addType()}
         />
         <button onClick={addType} className="bg-slate-900 text-white px-4 py-2 rounded text-sm font-bold hover:bg-primary transition-colors">
            Criar Categoria
         </button>
      </div>

      <div className="space-y-4">
        {types.map(type => (
          <div key={type.id} className="border border-slate-200 rounded-lg overflow-hidden">
            <div 
              className="bg-slate-50 p-3 flex items-center justify-between cursor-pointer hover:bg-slate-100 transition-colors group"
              onClick={() => setExpandedType(expandedType === type.id ? null : type.id)}
            >
              <h3 className="font-bold text-slate-800 flex items-center gap-2">
                {expandedType === type.id ? <ChevronDown size={16}/> : <ChevronRight size={16}/>}
                {type.name}
              </h3>
              <button 
                onClick={(e) => { e.stopPropagation(); deleteItem('catalog_types', type.id); }} 
                className="text-slate-300 hover:text-red-500 p-2 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={18}/>
              </button>
            </div>

            {expandedType === type.id && (
              <div className="p-4 bg-white space-y-4 animate-in slide-in-from-top-2 border-t border-slate-100">
                <div className="flex gap-2 mb-4 pl-4 border-l-2 border-slate-200">
                  <input 
                    placeholder={`Novo Serviço em ${type.name}...`} 
                    className="border p-1.5 text-sm rounded flex-1"
                    value={newService} onChange={e => setNewService(e.target.value)}
                  />
                  <button onClick={() => addService(type.id)} className="bg-slate-800 text-white px-3 text-xs rounded font-bold">Add Serviço</button>
                </div>

                {type.catalog_services.map((svc: any) => (
                  <div key={svc.id} className="ml-2 pl-4 border-l-2 border-slate-200">
                    <div className="flex justify-between items-center group mb-2">
                      <span 
                        className="text-sm font-semibold text-slate-700 cursor-pointer hover:text-primary flex items-center gap-1"
                        onClick={() => setExpandedService(expandedService === svc.id ? null : svc.id)}
                      >
                        {expandedService === svc.id ? <ChevronDown size={14}/> : <ChevronRight size={14}/>} {svc.name}
                      </span>
                      <button onClick={() => deleteItem('catalog_services', svc.id)} className="opacity-0 group-hover:opacity-100 text-red-400 p-1"><Trash2 size={14}/></button>
                    </div>

                    {expandedService === svc.id && (
                      <div className="mt-2 ml-2 p-3 bg-slate-50 rounded text-sm space-y-3">
                         <div className="flex gap-2">
                            <input 
                              placeholder={`Nova Opção para ${svc.name}...`} 
                              className="border p-1 text-xs rounded flex-1"
                              value={newOption} onChange={e => setNewOption(e.target.value)}
                            />
                            <button onClick={() => addOption(svc.id)} className="bg-white border px-2 text-xs rounded font-medium hover:bg-slate-100">Add Opção</button>
                         </div>
                         
                         {svc.catalog_options.map((opt: any) => (
                           <div key={opt.id} className="bg-white p-2 rounded border border-slate-200">
                              <div className="flex justify-between items-center group mb-2 border-b pb-1">
                                 <span 
                                    className="font-medium text-slate-800 cursor-pointer flex items-center gap-1"
                                    onClick={() => setExpandedOption(expandedOption === opt.id ? null : opt.id)}
                                  >
                                    {expandedOption === opt.id ? <ChevronDown size={12}/> : <ChevronRight size={12}/>}
                                    {opt.name}
                                  </span>
                                 <button onClick={() => deleteItem('catalog_options', opt.id)} className="text-red-300 hover:text-red-500"><Trash2 size={12}/></button>
                              </div>
                              
                              {expandedOption === opt.id && (
                                <div className="pl-4 space-y-2 animate-in slide-in-from-top-1">
                                  <p className="text-[10px] uppercase font-bold text-slate-400">Tarefas Automáticas:</p>
                                  {opt.task_templates.map((tpl: any) => (
                                    <div key={tpl.id} className="flex justify-between items-center text-xs text-slate-600 bg-slate-50 p-1.5 rounded border border-slate-100">
                                       <span>{tpl.title} <span className="text-slate-400 font-medium">({tpl.default_area})</span></span>
                                       <button onClick={() => deleteItem('task_templates', tpl.id)} className="text-slate-400 hover:text-red-500"><X size={12}/></button>
                                    </div>
                                  ))}
                                  <div className="flex gap-1 pt-1">
                                    <input placeholder="Nova Tarefa" className="border text-xs p-1 flex-1 rounded" value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})}/>
                                    <select className="border text-xs p-1 rounded bg-white" value={newTask.area} onChange={e => setNewTask({...newTask, area: e.target.value})}>
                                      <option value="Jornalismo">Jornalismo</option><option value="Design">Design</option><option value="Produção">Produção</option><option value="Webdesign">Webdesign</option><option value="Fotografia">Fotografia</option>
                                    </select>
                                    <button onClick={() => addTask(opt.id)} className="bg-green-100 text-green-700 px-2 rounded font-bold text-xs hover:bg-green-200">+</button>
                                  </div>
                                </div>
                              )}
                           </div>
                         ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// --- 3. CONFIGURAÇÃO DE WORKFLOW ---
function WorkflowSettings() {
  const [workflows, setWorkflows] = useState<any[]>([])
  const [selectedWorkflow, setSelectedWorkflow] = useState<any | null>(null)
  const [newWorkflowName, setNewWorkflowName] = useState('')
  const [newStageName, setNewStageName] = useState('')
  const [stages, setStages] = useState<any[]>([])

  useEffect(() => { fetchWorkflows() }, [])

  async function fetchWorkflows() {
    const { data } = await supabase.from('workflows').select('*').order('created_at')
    setWorkflows(data || [])
  }

  async function createWorkflow() {
    if (!newWorkflowName) return
    const { error } = await supabase.from('workflows').insert({ name: newWorkflowName })
    if (error) alert(error.message)
    else { setNewWorkflowName(''); fetchWorkflows() }
  }

  async function deleteWorkflow(id: string) {
    if (!confirm('ATENÇÃO: Apagar um fluxo apagará TODAS as demandas e etapas dentro dele. Continuar?')) return
    await supabase.from('workflows').delete().eq('id', id)
    fetchWorkflows()
    if (selectedWorkflow?.id === id) setSelectedWorkflow(null)
  }

  useEffect(() => {
    if (selectedWorkflow) fetchStages(selectedWorkflow.id)
  }, [selectedWorkflow])

  async function fetchStages(workflowId: string) {
    const { data } = await supabase.from('demand_stages').select('*').eq('workflow_id', workflowId).order('position')
    setStages(data || [])
  }

  async function addStage() {
    if (!newStageName || !selectedWorkflow) return
    const nextPos = stages.length + 1
    const { error } = await supabase.from('demand_stages').insert({ 
      name: newStageName, 
      position: nextPos, 
      workflow_id: selectedWorkflow.id,
      color: 'bg-slate-50' 
    })
    if (error) alert(error.message)
    else { setNewStageName(''); fetchStages(selectedWorkflow.id) }
  }

  async function updateStageName(id: string, newName: string) {
    await supabase.from('demand_stages').update({ name: newName }).eq('id', id)
  }

  async function moveStage(index: number, direction: 'up' | 'down') {
    if (direction === 'up' && index === 0) return
    if (direction === 'down' && index === stages.length - 1) return

    const otherIndex = direction === 'up' ? index - 1 : index + 1
    const currentStage = stages[index]
    const otherStage = stages[otherIndex]

    await supabase.from('demand_stages').update({ position: otherStage.position }).eq('id', currentStage.id)
    await supabase.from('demand_stages').update({ position: currentStage.position }).eq('id', otherStage.id)
    fetchStages(selectedWorkflow!.id)
  }

  async function deleteStage(id: string) {
    if(!confirm('Apagar esta coluna? As demandas nela ficarão invisíveis até serem movidas.')) return
    const { error } = await supabase.from('demand_stages').delete().eq('id', id)
    if (error) alert('Erro ao apagar: ' + error.message)
    else fetchStages(selectedWorkflow!.id)
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      <div className="col-span-1 border-r border-slate-100 pr-6 space-y-6">
        <h3 className="font-bold text-slate-700 uppercase text-xs">Seus Fluxos</h3>
        <div className="space-y-2">
          {workflows.map(wf => (
            <div 
              key={wf.id}
              onClick={() => setSelectedWorkflow(wf)}
              className={`p-3 rounded-lg border cursor-pointer flex justify-between items-center transition-all ${
                selectedWorkflow?.id === wf.id 
                  ? 'bg-slate-900 text-white border-slate-900' 
                  : 'bg-white border-slate-200 hover:border-slate-300 text-slate-600'
              }`}
            >
              <span className="font-medium text-sm">{wf.name}</span>
              {wf.is_default ? (
                <span className="text-[10px] bg-white/20 px-1.5 rounded">Padrão</span>
              ) : (
                <button onClick={(e) => { e.stopPropagation(); deleteWorkflow(wf.id) }} className="hover:text-red-400 p-1">
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <input 
            className="border p-2 rounded text-sm w-full outline-none focus:ring-1 focus:ring-primary"
            placeholder="Novo Fluxo..."
            value={newWorkflowName} onChange={e => setNewWorkflowName(e.target.value)}
          />
          <button onClick={createWorkflow} className="bg-slate-100 p-2 rounded hover:bg-slate-200"><Plus size={18} /></button>
        </div>
      </div>

      <div className="col-span-2 space-y-6">
        {!selectedWorkflow ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-xl min-h-[300px]">
            <KanbanSquare size={48} className="mb-2 opacity-50" />
            <p>Selecione um fluxo ao lado para editar suas colunas.</p>
          </div>
        ) : (
          <div className="animate-in fade-in slide-in-from-left-4 duration-300">
            <div className="bg-blue-50 p-4 rounded-lg text-sm text-blue-800 mb-6">
               Editando colunas de: <strong>{selectedWorkflow.name}</strong>
            </div>
            <div className="space-y-2 mb-6">
              {stages.map((stage, idx) => (
                <div key={stage.id} className="flex items-center gap-3 bg-white p-3 rounded border border-slate-200 shadow-sm group">
                   <div className="flex flex-col gap-1 text-slate-400">
                      <button onClick={() => moveStage(idx, 'up')} disabled={idx === 0} className="hover:text-primary disabled:opacity-20"><ChevronUp size={14}/></button>
                      <button onClick={() => moveStage(idx, 'down')} disabled={idx === stages.length - 1} className="hover:text-primary disabled:opacity-20"><ChevronDown size={14}/></button>
                   </div>
                   <div className="flex-1">
                      <input 
                        type="text" defaultValue={stage.name}
                        onBlur={(e) => updateStageName(stage.id, e.target.value)}
                        className="font-bold text-slate-700 w-full border-transparent hover:border-slate-200 focus:border-primary border rounded px-2 py-1 outline-none"
                      />
                   </div>
                   <button onClick={() => deleteStage(stage.id)} className="text-slate-300 hover:text-red-500"><Trash2 size={16}/></button>
                </div>
              ))}
              {stages.length === 0 && <p className="text-sm text-slate-400 italic">Sem colunas definidas.</p>}
            </div>
            <div className="flex gap-2 border-t pt-4">
               <input 
                 className="flex-1 border p-2 rounded text-sm outline-none focus:ring-2 focus:ring-primary"
                 placeholder={`Nova coluna em ${selectedWorkflow.name}...`}
                 value={newStageName} onChange={e => setNewStageName(e.target.value)}
                 onKeyDown={e => e.key === 'Enter' && addStage()}
               />
               <button onClick={addStage} className="bg-slate-900 text-white px-4 py-2 rounded text-sm font-bold">Adicionar Coluna</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}