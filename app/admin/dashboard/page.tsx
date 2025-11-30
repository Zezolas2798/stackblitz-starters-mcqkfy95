'use client'

import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, Cell, PieChart, Pie, Legend, AreaChart, Area
} from 'recharts'
import { 
  TrendingUp, Users, CheckCircle2, AlertCircle, 
  ArrowUpRight, Clock, Filter, Calendar as CalendarIcon, Download, Share2
} from 'lucide-react'
import { format, differenceInDays, isAfter, subDays } from 'date-fns'
import { ReportGenerator } from '@/components/ReportGenerator'

// --- CORREÇÃO DE TIPAGEM DO RECHARTS (BYPASS) ---
// Isso resolve o erro "Type 'Element' is not assignable to type 'ReactNode'" e erros de ref
const ResponsiveContainerPlot = ResponsiveContainer as any;
const BarChartPlot = BarChart as any;
const BarPlot = Bar as any;
const XAxisPlot = XAxis as any;
const YAxisPlot = YAxis as any;
const CartesianGridPlot = CartesianGrid as any;
const TooltipPlot = RechartsTooltip as any;
const PieChartPlot = PieChart as any;
const PiePlot = Pie as any;
const CellPlot = Cell as any;
const LegendPlot = Legend as any;
const AreaChartPlot = AreaChart as any;
const AreaPlot = Area as any;

export default function SuperDashboardPage() {
  const [activeTab, setActiveTab] = useState<'intake' | 'performance' | 'social'>('intake')
  const [loading, setLoading] = useState(true)
  
  const [dateStart, setDateStart] = useState(new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0])
  const [dateEnd, setDateEnd] = useState(new Date().toISOString().split('T')[0])
  const [selectedDept, setSelectedDept] = useState('all')

  const [kpis, setKpis] = useState<any>({})
  const [charts, setCharts] = useState<any>({})
  const [socialData, setSocialData] = useState<any[]>([])

  useEffect(() => {
    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateStart, dateEnd, selectedDept]) 

  async function fetchData() {
    setLoading(true)
    
    const queryStart = new Date(dateStart).toISOString()
    const queryEnd = new Date(dateEnd)
    queryEnd.setHours(23, 59, 59, 999)
    const queryEndISO = queryEnd.toISOString()

    let queryDemands = supabase
      .from('demands')
      .select('id, created_at, deadline_date, completed_at, status, type_demanda, requester_department')
      .gte('created_at', queryStart)
      .lte('created_at', queryEndISO)
    
    let queryTasks = supabase
      .from('tasks')
      .select('id, created_at, updated_at, due_date, status, area')
      .gte('created_at', queryStart)
      .lte('created_at', queryEndISO)

    let querySocial = supabase
      .from('social_metrics')
      .select('*, social_accounts(platform)')
      .gte('date_recorded', dateStart)
      .lte('date_recorded', dateEnd)
      .order('date_recorded', { ascending: true })

    if (selectedDept !== 'all') {
       queryTasks = queryTasks.eq('area', selectedDept)
    }

    const { data: demands } = await queryDemands
    const { data: tasks } = await queryTasks
    const { data: social } = await querySocial

    if (demands && tasks) {
      processMetrics(demands, tasks)
    }
    
    if (social) {
      processSocialMetrics(social)
    }

    setLoading(false)
  }

  function processMetrics(demands: any[], tasks: any[]) {
    const totalDemands = demands.length
    const pendingDemands = demands.filter(d => d.status === 'pending').length
    
    const completedDemands = demands.filter(d => d.status === 'completed') 
    const lateDemands = completedDemands.filter(d => {
       if (!d.deadline_date) return false
       const endDate = d.completed_at ? new Date(d.completed_at) : new Date()
       return isAfter(endDate, new Date(d.deadline_date))
    }).length
    
    const onTimePercentage = totalDemands > 0 ? Math.round(((totalDemands - lateDemands) / totalDemands) * 100) : 100

    const typeCount: Record<string, number> = {}
    demands.forEach(d => {
       const type = d.type_demanda || 'Outros'
       typeCount[type] = (typeCount[type] || 0) + 1
    })
    const chartTypes = Object.entries(typeCount).map(([name, value]) => ({ name, value }))

    const tasksDone = tasks.filter(t => t.status === 'done')
    
    let totalDays = 0
    tasksDone.forEach(t => {
       const start = new Date(t.created_at)
       const end = new Date(t.updated_at)
       totalDays += differenceInDays(end, start)
    })
    const avgLeadTime = tasksDone.length > 0 ? (totalDays / tasksDone.length).toFixed(1) : '0'

    const statusCount = { todo: 0, in_progress: 0, review: 0, done: 0 }
    tasks.forEach(t => {
       // @ts-ignore
       if (statusCount[t.status] !== undefined) statusCount[t.status]++
    })
    const chartTaskStatus = [
       { name: 'A Fazer', value: statusCount.todo, color: '#94a3b8' },
       { name: 'Em Andamento', value: statusCount.in_progress, color: '#3b82f6' },
       { name: 'Revisão', value: statusCount.review, color: '#f59e0b' },
       { name: 'Concluído', value: statusCount.done, color: '#22c55e' },
    ]

    setKpis({ totalDemands, pendingDemands, onTimePercentage, avgLeadTime, totalTasks: tasks.length, tasksDoneCount: tasksDone.length })
    setCharts({ types: chartTypes, taskStatus: chartTaskStatus })
  }

  function processSocialMetrics(data: any[]) {
    const groupedByDate: any = {}
    
    data.forEach(metric => {
      const dateKey = format(new Date(metric.date_recorded), 'dd/MM')
      const platform = metric.social_accounts?.platform || 'other'
      
      if (!groupedByDate[dateKey]) groupedByDate[dateKey] = { date: dateKey }
      groupedByDate[dateKey][platform] = metric.followers_count
    })

    setSocialData(Object.values(groupedByDate))
  }

  return (
    <div className="space-y-8 pb-20">
      
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Painel de Controle</h1>
          <p className="text-slate-500">Inteligência de dados para tomada de decisão.</p>
        </div>
        
        <div className="flex flex-wrap gap-2 bg-white p-2 rounded-lg border border-slate-200 shadow-sm items-center">
           <div className="flex items-center gap-2 px-2 border-r border-slate-200 text-slate-500">
              <Filter size={16}/>
              <span className="text-xs font-bold uppercase hidden sm:inline">Filtros:</span>
           </div>
           
           <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded px-2 py-1">
              <CalendarIcon size={14} className="text-slate-400"/>
              <input 
                type="date" 
                className="bg-transparent text-sm text-slate-700 outline-none w-[110px]"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
              />
              <span className="text-slate-400 text-xs">até</span>
              <input 
                type="date" 
                className="bg-transparent text-sm text-slate-700 outline-none w-[110px]"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
              />
           </div>

           <select 
             className="bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-sm outline-none"
             value={selectedDept} onChange={e => setSelectedDept(e.target.value)}
           >
             <option value="all">Todas as Áreas</option>
             <option value="Jornalismo">Jornalismo</option>
             <option value="Design">Design</option>
             <option value="Produção">Produção</option>
             <option value="Webdesign">Webdesign</option>
           </select>

           <ReportGenerator 
              data={{
                dateRange: { start: dateStart, end: dateEnd },
                kpis: kpis,
                charts: charts,
                socialData: socialData
              }} 
           />
        </div>
      </div>

      <div className="border-b border-slate-200 flex gap-8">
         <TabButton active={activeTab === 'intake'} onClick={() => setActiveTab('intake')} label="Recebimento & Demandas" />
         <TabButton active={activeTab === 'performance'} onClick={() => setActiveTab('performance')} label="Desenvolvimento & Time" />
         <TabButton active={activeTab === 'social'} onClick={() => setActiveTab('social')} label="Redes Sociais" />
      </div>

      {loading ? (
         <div className="py-20 text-center text-slate-400">Calculando indicadores...</div>
      ) : (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
           
           {activeTab === 'intake' && (
             <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <KpiCard title="Demandas Recebidas" value={kpis.totalDemands} icon={ArrowUpRight} subtext="Neste período" />
                   <KpiCard title="Fila de Triagem" value={kpis.pendingDemands} icon={AlertCircle} alert={kpis.pendingDemands > 5} subtext="Aguardando aprovação" />
                   <KpiCard title="SLA (No Prazo)" value={`${kpis.onTimePercentage}%`} icon={CheckCircle2} trend="Meta: 90%" trendUp={kpis.onTimePercentage >= 90} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                   <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                      <h3 className="font-bold text-slate-700 mb-6">Volume por Tipo</h3>
                      <div className="h-[300px]">
                         <ResponsiveContainerPlot width="100%" height="100%">
                            <BarChartPlot data={charts.types} layout="vertical" margin={{left: 40}}>
                               <CartesianGridPlot strokeDasharray="3 3" horizontal={false}/>
                               <XAxisPlot type="number" hide/>
                               <YAxisPlot dataKey="name" type="category" width={100} tick={{fontSize: 12}} />
                               <TooltipPlot />
                               <BarPlot dataKey="value" fill="#3b82f6" radius={[0,4,4,0]} barSize={30} />
                            </BarChartPlot>
                         </ResponsiveContainerPlot>
                      </div>
                   </div>
                   <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-8 rounded-xl shadow-lg flex flex-col justify-center">
                      <h3 className="text-xl font-bold mb-4">Insights de Recebimento</h3>
                      <p className="text-slate-300 text-sm mb-4">
                        Os dados exibidos referem-se ao período de <strong>{format(new Date(dateStart), 'dd/MM')}</strong> até <strong>{format(new Date(dateEnd), 'dd/MM')}</strong>.
                      </p>
                      <div className="mt-auto pt-4 border-t border-slate-700 text-xs text-slate-400">Atualizado agora</div>
                   </div>
                </div>
             </div>
           )}

           {activeTab === 'performance' && (
             <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <KpiCard title="Tarefas Concluídas" value={kpis.tasksDoneCount} icon={CheckCircle2} subtext="Neste período" />
                   <KpiCard title="Lead Time Médio" value={`${kpis.avgLeadTime} dias`} icon={Clock} subtext="Criação até Entrega" />
                   <KpiCard title="Em Execução" value={kpis.totalTasks - kpis.tasksDoneCount} icon={TrendingUp} subtext="Tarefas abertas" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                   <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                      <h3 className="font-bold text-slate-700 mb-6">Status das Tarefas</h3>
                      <div className="h-[300px]">
                         <ResponsiveContainerPlot width="100%" height="100%">
                            <PieChartPlot>
                               <PiePlot data={charts.taskStatus} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                                  {charts.taskStatus?.map((entry: any, index: number) => <CellPlot key={`cell-${index}`} fill={entry.color} />)}
                               </PiePlot>
                               <TooltipPlot />
                               <LegendPlot verticalAlign="bottom" height={36}/>
                            </PieChartPlot>
                         </ResponsiveContainerPlot>
                      </div>
                   </div>
                   
                   <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                      <h3 className="font-bold text-slate-700 mb-6">Produtividade no Período</h3>
                      <div className="h-[300px] flex items-center justify-center bg-slate-50 rounded text-slate-400">
                         <p className="text-center text-sm px-4">
                           Use o seletor de datas acima para comparar a performance entre meses.
                         </p>
                      </div>
                   </div>
                </div>
             </div>
           )}

           {activeTab === 'social' && (
             <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                   <KpiCard title="Seguidores Totais" value="17.5k" icon={Users} trend="+120 neste período" trendUp={true} />
                   <KpiCard title="Engajamento Médio" value="4.2%" icon={Share2} />
                   <KpiCard title="Impressões" value="45k" icon={TrendingUp} subtext="Total acumulado" />
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
                   <h3 className="font-bold text-slate-700 mb-6">Evolução de Seguidores</h3>
                   <div className="h-[350px]">
                      <ResponsiveContainerPlot width="100%" height="100%">
                         <AreaChartPlot data={socialData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                            <defs>
                               <linearGradient id="colorInsta" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#8884d8" stopOpacity={0.8}/>
                                  <stop offset="95%" stopColor="#8884d8" stopOpacity={0}/>
                               </linearGradient>
                               <linearGradient id="colorLink" x1="0" y1="0" x2="0" y2="1">
                                  <stop offset="5%" stopColor="#82ca9d" stopOpacity={0.8}/>
                                  <stop offset="95%" stopColor="#82ca9d" stopOpacity={0}/>
                               </linearGradient>
                            </defs>
                            <XAxisPlot dataKey="date" />
                            <YAxisPlot />
                            <TooltipPlot />
                            <LegendPlot />
                            <AreaPlot type="monotone" dataKey="instagram" stroke="#8884d8" fillOpacity={1} fill="url(#colorInsta)" name="Instagram" />
                            <AreaPlot type="monotone" dataKey="linkedin" stroke="#82ca9d" fillOpacity={1} fill="url(#colorLink)" name="LinkedIn" />
                         </AreaChartPlot>
                      </ResponsiveContainerPlot>
                   </div>
                </div>
             </div>
           )}

        </div>
      )}
    </div>
  )
}

function TabButton({ active, onClick, label }: any) {
  return (
    <button 
      onClick={onClick}
      className={`pb-4 px-2 text-sm font-bold border-b-2 transition-colors ${
        active ? 'border-primary text-primary' : 'border-transparent text-slate-500 hover:text-slate-700'
      }`}
    >
      {label}
    </button>
  )
}

function KpiCard({ title, value, icon: Icon, trend, trendUp, alert, subtext }: any) {
  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-center justify-between mb-4">
        <span className="text-sm font-medium text-slate-500">{title}</span>
        <div className={`p-2 rounded-lg ${alert ? 'bg-red-50 text-red-600' : 'bg-slate-50 text-slate-600'}`}>
          <Icon size={20} />
        </div>
      </div>
      <div className="flex items-end gap-2">
        <span className={`text-3xl font-bold ${alert ? 'text-red-600' : 'text-slate-900'}`}>{value}</span>
        {trend && (
          <span className={`text-xs font-medium mb-1 flex items-center ${trendUp ? 'text-green-600' : 'text-slate-500'}`}>
            {trendUp ? <ArrowUpRight size={14} /> : null}
            {trend}
          </span>
        )}
      </div>
      {subtext && <p className="text-xs text-slate-400 mt-1">{subtext}</p>}
    </div>
  )
}