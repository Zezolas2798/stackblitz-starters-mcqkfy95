'use client'

import { useRef, useState } from 'react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { Download, LayoutDashboard, Calendar, CheckCircle2, TrendingUp, Users, AlertCircle } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Tipagem dos dados que o relatório espera receber
type ReportProps = {
  dateRange: { start: string, end: string }
  kpis: {
    totalDemands: number
    pendingDemands: number
    onTimePercentage: number
    avgLeadTime: string
    totalTasks: number
    tasksDoneCount: number
  }
  charts: {
    types: { name: string, value: number }[]
    taskStatus: { name: string, value: number, color: string }[]
  }
  socialData: any[]
}

export function ReportGenerator({ data }: { data: ReportProps }) {
  const [generating, setGenerating] = useState(false)
  const reportRef = useRef<HTMLDivElement>(null)

  const handleDownload = async () => {
    if (!reportRef.current) return
    setGenerating(true)

    try {
      // 1. Aguarda um momento para garantir que o DOM oculto renderizou
      await new Promise(resolve => setTimeout(resolve, 100))

      // 2. Captura o elemento HTML invisível
      const canvas = await html2canvas(reportRef.current, {
        scale: 2, // Alta resolução (evita borrar textos)
        useCORS: true,
        backgroundColor: '#ffffff'
      })

      // 3. Configurações do PDF (A4)
      const imgData = canvas.toDataURL('image/png')
      const pdf = new jsPDF('p', 'mm', 'a4')
      
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      const imgWidth = canvas.width
      const imgHeight = canvas.height
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight)
      
      // Centraliza e ajusta altura proporcional
      const finalHeight = (imgHeight * pdfWidth) / imgWidth
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, finalHeight)
      
      // 4. Salva o arquivo
      const filename = `Relatorio_Gestao_${format(new Date(), 'yyyy-MM-dd')}.pdf`
      pdf.save(filename)

    } catch (error) {
      console.error('Erro ao gerar PDF:', error)
      alert('Ocorreu um erro ao gerar o relatório.')
    } finally {
      setGenerating(false)
    }
  }

  // Se os dados essenciais não estiverem carregados, desabilita o botão
  if (!data.kpis || data.kpis.totalDemands === undefined) {
    return (
      <button disabled className="bg-slate-100 text-slate-400 p-1.5 rounded ml-2 cursor-not-allowed">
        <Download size={16} />
      </button>
    )
  }

  return (
    <>
      {/* BOTÃO VISÍVEL NO DASHBOARD */}
      <button 
        onClick={handleDownload}
        disabled={generating}
        className="bg-slate-900 hover:bg-primary text-white px-3 py-1.5 rounded ml-2 transition-colors flex items-center gap-2 text-xs font-bold"
        title="Gerar Relatório PDF"
      >
        {generating ? (
          <span className="animate-pulse">Gerando...</span>
        ) : (
          <>
            <Download size={14} /> PDF
          </>
        )}
      </button>

      {/* --- O DOCUMENTO INVISÍVEL (TEMPLATE A4) --- */}
      {/* Posicionado fora da tela para não quebrar o layout, mas renderizado no DOM */}
      <div style={{ position: 'absolute', top: '-10000px', left: '-10000px' }}>
        <div ref={reportRef} className="w-[800px] min-h-[1120px] bg-white p-12 text-slate-900 font-sans border border-gray-200">
          
          {/* CABEÇALHO */}
          <div className="border-b-2 border-slate-900 pb-6 mb-8 flex justify-between items-end">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 uppercase tracking-tight flex items-center gap-3">
                <LayoutDashboard size={32} /> Relatório de Gestão
              </h1>
              <p className="text-slate-500 mt-2 text-sm font-medium">Departamento de Comunicação Interna</p>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400 uppercase font-bold mb-1">Período de Análise</div>
              <div className="text-lg font-bold text-primary flex items-center gap-2 justify-end">
                <Calendar size={18} />
                {format(new Date(data.dateRange.start), 'dd/MM/yy')} até {format(new Date(data.dateRange.end), 'dd/MM/yy')}
              </div>
            </div>
          </div>

          {/* 1. RESUMO EXECUTIVO (KPIS GERAIS) */}
          <div className="mb-10">
            <h2 className="text-lg font-bold text-slate-900 uppercase mb-4 border-l-4 border-primary pl-3">Resumo Executivo</h2>
            <div className="grid grid-cols-4 gap-4">
              <MetricBox label="Demandas Totais" value={data.kpis.totalDemands} />
              <MetricBox label="Concluídas" value={data.kpis.tasksDoneCount} highlight={true} />
              <MetricBox 
                label="SLA (No Prazo)" 
                value={`${data.kpis.onTimePercentage}%`} 
                highlight={data.kpis.onTimePercentage >= 90} 
                color={data.kpis.onTimePercentage >= 90 ? 'text-green-600' : 'text-red-600'}
              />
              <MetricBox label="Lead Time Médio" value={`${data.kpis.avgLeadTime} dias`} />
            </div>
          </div>

          {/* 2. DETALHAMENTO DE DEMANDAS */}
          <div className="mb-10 grid grid-cols-2 gap-10">
            <div>
              <h2 className="text-sm font-bold text-slate-500 uppercase mb-3 border-b pb-1">Volume por Tipo</h2>
              <table className="w-full text-sm">
                <thead className="bg-slate-100 text-slate-600">
                  <tr>
                    <th className="p-2 text-left">Tipo de Demanda</th>
                    <th className="p-2 text-right">Qtd.</th>
                  </tr>
                </thead>
                <tbody>
                  {data.charts.types?.map((t: any, i: number) => (
                    <tr key={i} className="border-b border-slate-100 last:border-0">
                      <td className="p-2 font-medium">{t.name}</td>
                      <td className="p-2 text-right font-bold text-slate-700">{t.value}</td>
                    </tr>
                  ))}
                  {(!data.charts.types || data.charts.types.length === 0) && (
                    <tr><td colSpan={2} className="p-2 text-center text-slate-400">Sem dados</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            
            <div className="bg-slate-50 p-6 rounded border border-slate-200">
              <h3 className="font-bold mb-3 flex items-center gap-2 text-slate-800">
                <CheckCircle2 size={18} className="text-primary"/> Análise de Eficiência
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed mb-4 text-justify">
                Neste período, a equipe de comunicação processou um total de <strong>{data.kpis.totalDemands} demandas</strong>. 
                Atualmente, existem <strong>{data.kpis.pendingDemands} solicitações</strong> aguardando triagem no inbox.
              </p>
              <div className="flex items-center gap-2 text-sm font-bold text-slate-700 bg-white p-3 rounded border border-slate-200 shadow-sm">
                <AlertCircle size={16} className={data.kpis.pendingDemands > 5 ? "text-red-500" : "text-green-500"}/>
                Status da Fila: {data.kpis.pendingDemands > 5 ? "ALERTA (Alta Demanda)" : "NORMAL (Fluxo Controlado)"}
              </div>
            </div>
          </div>

          {/* 3. PERFORMANCE SOCIAL (TABELA) */}
          <div className="mb-8">
            <h2 className="text-lg font-bold text-slate-900 uppercase mb-4 border-l-4 border-blue-500 pl-3">Digital & Social</h2>
            
            <div className="grid grid-cols-3 gap-6 mb-6">
               <div className="border p-4 rounded text-center bg-white shadow-sm">
                  <div className="text-xs text-slate-400 uppercase mb-1">Crescimento</div>
                  <div className="text-xl font-bold text-slate-800 flex justify-center items-center gap-2">
                    <TrendingUp size={20} className="text-green-500"/> Positivo
                  </div>
               </div>
               <div className="border p-4 rounded text-center bg-white shadow-sm">
                  <div className="text-xs text-slate-400 uppercase mb-1">Seguidores (Total)</div>
                  <div className="text-xl font-bold text-slate-800 flex justify-center items-center gap-2">
                    <Users size={20} className="text-blue-500"/> ~17.5k
                  </div>
               </div>
               <div className="border p-4 rounded text-center bg-white shadow-sm">
                  <div className="text-xs text-slate-400 uppercase mb-1">Engajamento Médio</div>
                  <div className="text-xl font-bold text-slate-800">4.2%</div>
               </div>
            </div>

            {data.socialData && data.socialData.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-500 mb-2">Últimos Registros (Amostra)</h3>
                <div className="grid grid-cols-5 text-xs text-slate-500 border-b pb-1 mb-1 font-bold">
                   <div>Data</div>
                   <div>Instagram</div>
                   <div>LinkedIn</div>
                </div>
                {data.socialData.slice(-5).map((row: any, i: number) => (
                   <div key={i} className="grid grid-cols-5 text-xs text-slate-700 py-1 border-b border-slate-50">
                      <div>{row.date}</div>
                      <div className="font-medium">{row.instagram?.toLocaleString() || '-'}</div>
                      <div className="font-medium">{row.linkedin?.toLocaleString() || '-'}</div>
                   </div>
                ))}
              </div>
            )}
          </div>

          {/* RODAPÉ */}
          <div className="mt-auto pt-8 border-t-2 border-slate-100 text-center">
            <p className="text-xs text-slate-400 uppercase font-bold tracking-widest mb-1">
              Sistema Integrado de Gestão de Comunicação
            </p>
            <p className="text-[10px] text-slate-400">
              Relatório gerado em: {format(new Date(), "dd 'de' MMMM 'de' yyyy 'às' HH:mm", { locale: ptBR })}
            </p>
          </div>

        </div>
      </div>
    </>
  )
}

// Subcomponente Visual para o PDF
function MetricBox({ label, value, highlight, color }: any) {
  return (
    <div className={`p-4 border rounded-lg ${highlight ? 'bg-slate-50 border-slate-300' : 'bg-white border-slate-200'}`}>
      <div className="text-[10px] text-slate-500 uppercase font-bold mb-1 tracking-wide">{label}</div>
      <div className={`text-2xl font-extrabold ${color || 'text-slate-900'}`}>{value}</div>
    </div>
  )
}