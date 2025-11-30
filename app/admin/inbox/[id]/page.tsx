'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { 
  ArrowLeft, Calendar, User, Clock, CheckCircle2, 
  AlertTriangle, Briefcase, FileText, Layers, XCircle
} from 'lucide-react'

// Tipos para nosso Catálogo Hierárquico
type CatalogOption = { id: string; name: string }
type CatalogService = { id: string; name: string; catalog_options: CatalogOption[] }
type CatalogType = { id: string; name: string; catalog_services: CatalogService[] }

export default function DemandDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  
  // Estados de Dados da Demanda
  const [demand, setDemand] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false) // Para o botão de loading ao salvar

  // Estados do Catálogo (Vêm do Banco)
  const [catalog, setCatalog] = useState<CatalogType[]>([])

  // Estados de Seleção do Usuário (O Fluxo em Cascata)
  const [priority, setPriority] = useState('medium')
  const [deadline, setDeadline] = useState('')
  
  // 1. Categoria Selecionada (ID)
  const [selectedTypeId, setSelectedTypeId] = useState<string>('')
  // 2. Serviços Selecionados (IDs)
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([])
  // 3. Opções Finais Selecionadas (IDs) - Isso é o que salva no banco!
  const [selectedOptionIds, setSelectedOptionIds] = useState<string[]>([])

  // Labels para tradução
  const priorityLabels: Record<string, string> = {
    low: 'Baixa', medium: 'Média', high: 'Alta', urgent: 'Urgente'
  }

  // --- CARREGAMENTO INICIAL ---
  useEffect(() => {
    async function loadData() {
      // 1. Busca a Demanda
      const { data: demandData } = await supabase
        .from('demands')
        .select('*')
        .eq('id', params.id)
        .single()

      if (demandData) {
        setDemand(demandData)
        setPriority(demandData.priority || 'medium')
        if (demandData.deadline_date) {
           setDeadline(new Date(demandData.deadline_date).toISOString().split('T')[0])
        }
      }

      // 2. Busca o Catálogo Completo (Hierarquia: Tipo -> Serviço -> Opção)
      const { data: catalogData, error } = await supabase
        .from('catalog_types')
        .select(`
          id, 
          name, 
          catalog_services (
            id, 
            name, 
            catalog_options (id, name)
          )
        `)
        .eq('active', true)
        .order('name')

      if (error) console.error("Erro ao carregar catálogo:", error)
      if (catalogData) setCatalog(catalogData as any)

      setLoading(false)
    }
    loadData()
  }, [params.id])


  // --- MANIPULADORES DE SELEÇÃO ---

  // Quando troca a Categoria, limpa tudo abaixo
  const handleTypeChange = (typeId: string) => {
    setSelectedTypeId(typeId)
    setSelectedServiceIds([])
    setSelectedOptionIds([])
  }

  // Toggle de Serviço (Adiciona ou Remove)
  const toggleService = (serviceId: string) => {
    setSelectedServiceIds(prev => {
      if (prev.includes(serviceId)) {
        return prev.filter(id => id !== serviceId)
      }
      return [...prev, serviceId]
    })
  }

  // Toggle de Opção Final
  const toggleOption = (optionId: string) => {
    setSelectedOptionIds(prev => 
      prev.includes(optionId) ? prev.filter(id => id !== optionId) : [...prev, optionId]
    )
  }

  // --- AÇÃO PRINCIPAL: APROVAR (LÓGICA CORRIGIDA) ---
  const handleApprove = async () => {
    if (!deadline) return alert("Por favor, defina uma data de entrega.")
    if (selectedOptionIds.length === 0) return alert("Selecione pelo menos uma opção de serviço.")
    
    setProcessing(true)

    try {
      // PASSO 1: Salva os Serviços Selecionados (Tabela Pivot)
      // Fazemos isso ANTES de aprovar, para que o gatilho encontre os dados
      const servicesToInsert = selectedOptionIds.map(optionId => ({
        demand_id: params.id,
        option_id: optionId
      }))

      // Limpa seleções anteriores se houver (segurança)
      await supabase.from('demand_services_selected').delete().eq('demand_id', params.id)

      const { error: servicesError } = await supabase
        .from('demand_services_selected')
        .insert(servicesToInsert)

      if (servicesError) throw servicesError

      // PASSO 2: Atualiza a Demanda (Status = Approved)
      // Isso vai disparar o Trigger no banco, que agora vai encontrar os serviços acima!
      const typeName = catalog.find(t => t.id === selectedTypeId)?.name || null

      const { error: updateError } = await supabase
        .from('demands')
        .update({
          status: 'approved',
          deadline_date: new Date(deadline).toISOString(),
          priority: priority,
          type_demanda: typeName
        })
        .eq('id', params.id)

      if (updateError) throw updateError

      // Sucesso!
      alert("Demanda aprovada com sucesso! As tarefas estão sendo geradas.")
      router.push('/admin/projects') // Manda direto para o Kanban

    } catch (error: any) {
      console.error(error)
      alert("Erro ao aprovar demanda: " + error.message)
    } finally {
      setProcessing(false)
    }
  }

  // --- RENDERIZADORES AUXILIARES ---
  
  const activeType = catalog.find(t => t.id === selectedTypeId)
  const activeServices = activeType?.catalog_services || []

  if (loading) return <div className="p-8 text-center text-slate-400">Carregando sistema...</div>
  if (!demand) return <div className="p-8 text-center">Demanda não encontrada.</div>

  return (
    <div className="max-w-6xl mx-auto pb-20">
      <button 
        onClick={() => router.back()} 
        className="flex items-center text-sm text-slate-500 hover:text-slate-900 mb-6 transition-colors"
      >
        <ArrowLeft size={16} className="mr-2" />
        Voltar para a lista
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* === COLUNA ESQUERDA: CONTEXTO === */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                {demand.type_demanda || 'Triagem'}
              </span>
              <span className="text-slate-400 text-sm">#{demand.legacy_id || demand.id.slice(0,8)}</span>
            </div>
            
            <h1 className="text-3xl font-bold text-slate-900 mb-2">{demand.title}</h1>
            
            <div className="flex flex-wrap gap-6 mt-6 pt-6 border-t border-slate-100">
              <div className="flex items-center gap-2 text-slate-600">
                <User size={18} className="text-slate-400" />
                <span className="text-sm font-medium">{demand.requester_name}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Briefcase size={18} className="text-slate-400" />
                <span className="text-sm">{demand.requester_department || 'Depto. N/A'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Clock size={18} className="text-slate-400" />
                <span className="text-sm">Data Pedido: {format(new Date(demand.request_date), 'dd/MM/yyyy')}</span>
              </div>
            </div>
          </div>

          <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm min-h-[400px]">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <FileText size={16} /> Detalhes da Solicitação
            </h2>
            <div className="prose prose-slate max-w-none text-slate-600 leading-relaxed whitespace-pre-wrap">
              {demand.description || "Nenhuma descrição fornecida pelo solicitante."}
            </div>
            
            {demand.missing_info && (
              <div className="mt-8 bg-amber-50 border border-amber-200 p-4 rounded-lg">
                <h3 className="text-amber-800 font-medium flex items-center gap-2 mb-2">
                  <AlertTriangle size={16} /> Informações Faltantes
                </h3>
                <p className="text-amber-700 text-sm">{demand.missing_info}</p>
              </div>
            )}
          </div>
        </div>

        {/* === COLUNA DIREITA: PAINEL DE AÇÃO === */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm sticky top-6">
            <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Layers className="text-primary" size={20} />
              Definição Técnica
            </h2>

            {/* 1. PRAZO */}
            <div className="mb-5">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Prazo Final</label>
              <div className="relative">
                <Calendar className="absolute left-3 top-2.5 text-slate-400" size={18} />
                <input 
                  type="date" 
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent outline-none text-sm"
                />
              </div>
            </div>

            {/* 2. PRIORIDADE */}
            <div className="mb-6">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Prioridade</label>
              <div className="flex gap-2">
                {['low', 'medium', 'high', 'urgent'].map((p) => (
                  <button
                    key={p}
                    onClick={() => setPriority(p)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md border capitalize transition-all ${
                      priority === p 
                        ? 'bg-slate-800 text-white border-slate-800 shadow-sm' 
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {priorityLabels[p]}
                  </button>
                ))}
              </div>
            </div>

            <hr className="my-6 border-slate-100" />

            {/* 3. SELEÇÃO DE CATEGORIA (Dropdown) */}
            <div className="mb-4">
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Categoria da Demanda</label>
              <select 
                className="w-full p-2.5 border border-slate-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-primary outline-none"
                value={selectedTypeId}
                onChange={(e) => handleTypeChange(e.target.value)}
              >
                <option value="">Selecione a categoria...</option>
                {catalog.map((type) => (
                  <option key={type.id} value={type.id}>{type.name}</option>
                ))}
              </select>
            </div>

            {/* 4. SELEÇÃO DE SERVIÇOS (Multi-check) */}
            {selectedTypeId && (
              <div className="mb-6 animate-in fade-in slide-in-from-top-2 duration-300">
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Serviços Necessários</label>
                <div className="grid grid-cols-1 gap-2 bg-slate-50 p-3 rounded-lg border border-slate-200">
                  {activeServices.length > 0 ? activeServices.map((service) => (
                    <label key={service.id} className="flex items-center gap-3 p-2 hover:bg-white rounded cursor-pointer transition-colors">
                      <input 
                        type="checkbox" 
                        checked={selectedServiceIds.includes(service.id)}
                        onChange={() => toggleService(service.id)}
                        className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary"
                      />
                      <span className="text-sm font-medium text-slate-700">{service.name}</span>
                    </label>
                  )) : (
                    <p className="text-xs text-slate-400 p-2">Sem serviços cadastrados para esta categoria.</p>
                  )}
                </div>
              </div>
            )}

            {/* 5. OPÇÕES FINAIS (Cascata) */}
            {selectedServiceIds.length > 0 && (
              <div className="mb-8 animate-in fade-in slide-in-from-top-4 duration-500">
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-2">Detalhamento das Tarefas</label>
                <div className="space-y-4 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
                  
                  {/* Itera sobre os serviços selecionados para mostrar suas opções */}
                  {activeServices
                    .filter(s => selectedServiceIds.includes(s.id))
                    .map(service => (
                      <div key={service.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                        <div className="bg-slate-100 px-3 py-2 border-b border-slate-200">
                          <h4 className="text-xs font-bold text-slate-700">{service.name}</h4>
                        </div>
                        <div className="p-2 space-y-1">
                          {service.catalog_options.map(option => (
                            <label key={option.id} className="flex items-start gap-2 p-1.5 hover:bg-slate-50 rounded cursor-pointer">
                              <input 
                                type="checkbox"
                                checked={selectedOptionIds.includes(option.id)}
                                onChange={() => toggleOption(option.id)}
                                className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 text-primary focus:ring-primary"
                              />
                              <span className="text-sm text-slate-600 leading-tight">{option.name}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                  ))}

                </div>
              </div>
            )}

            {/* BOTÕES DE FINALIZAÇÃO */}
            <div className="space-y-3 pt-2">
              <button 
                onClick={handleApprove}
                disabled={processing}
                className={`w-full bg-primary hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 ${processing ? 'opacity-70 cursor-wait' : ''}`}
              >
                {processing ? (
                  <>Salvando...</>
                ) : (
                  <>
                    <CheckCircle2 size={18} /> Aprovar e Gerar Tarefas
                  </>
                )}
              </button>
              
              <button className="w-full bg-white border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 font-medium py-2.5 px-4 rounded-lg transition-all text-sm flex items-center justify-center gap-2">
                <XCircle size={16} /> Rejeitar Demanda
              </button>
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}