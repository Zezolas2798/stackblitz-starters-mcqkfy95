import Link from 'next/link'
import { ArrowRight, LayoutDashboard, CheckCircle2, Zap, BarChart3, ShieldCheck } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      
      {/* NAVBAR SIMPLES */}
      <nav className="bg-white border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="font-bold text-xl text-slate-900 flex items-center gap-2">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white shadow-sm">
            <LayoutDashboard size={18} />
          </div>
          <span className="tracking-tight">Gestão Coms.</span>
        </div>
        <div className="flex items-center gap-4">
          <Link 
            href="/admin/dashboard" 
            className="text-sm font-medium text-slate-600 hover:text-primary transition-colors"
          >
            Acessar Painel
          </Link>
        </div>
      </nav>

      {/* HERO SECTION (O CONVITE PRINCIPAL) */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20 lg:py-32">
        <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          
          {/* Badge de Versão */}
          <div className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border border-blue-100 shadow-sm">
            <Zap size={12} fill="currentColor" /> Novo Sistema v1.0
          </div>
          
          {/* Título de Impacto */}
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
            Transforme demandas em <br className="hidden md:block"/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Fluxos Organizados</span>.
          </h1>
          
          {/* Subtítulo */}
          <p className="text-lg md:text-xl text-slate-500 max-w-2xl mx-auto leading-relaxed">
            Centralize a entrada de solicitações, automatize a criação de tarefas e acompanhe a produtividade da sua equipe de comunicação em uma única plataforma.
          </p>

          {/* Botão de Ação (CTA) */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Link 
              href="/admin/dashboard" 
              className="group bg-slate-900 text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-primary transition-all shadow-lg hover:shadow-xl hover:-translate-y-1 flex items-center gap-3"
            >
              Entrar no Sistema 
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>
        </div>

        {/* GRID DE RECURSOS (FEATURES) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto mt-24 text-left w-full px-4">
          <FeatureCard 
            icon={ShieldCheck}
            title="Triagem Unificada"
            desc="Receba demandas de e-mail e formulários em um Inbox único. Valide prazos e aprove com um clique."
            delay="delay-100"
          />
          <FeatureCard 
            icon={LayoutDashboard}
            title="Kanban Inteligente"
            desc="Tarefas geradas automaticamente com base em regras de negócio. Visualize o fluxo de ponta a ponta."
            delay="delay-200"
          />
          <FeatureCard 
            icon={BarChart3}
            title="Gestão de Capacidade"
            desc="Saiba exatamente quem está sobrecarregado e redistribua tarefas com base em dados reais."
            delay="delay-300"
          />
        </div>
      </main>

      {/* FOOTER */}
      <footer className="bg-white border-t border-slate-200 py-8 text-center">
        <p className="text-slate-400 text-sm">
          © {new Date().getFullYear()} Departamento de Comunicação Interna. Acesso Restrito.
        </p>
      </footer>
    </div>
  )
}

// Componente Auxiliar para os Cards
function FeatureCard({ icon: Icon, title, desc, delay }: any) {
  return (
    <div className={`bg-white p-8 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all hover:border-blue-200 group animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-backwards ${delay}`}>
      <div className="w-14 h-14 bg-slate-50 rounded-xl flex items-center justify-center text-slate-700 mb-6 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
        <Icon size={28} />
      </div>
      <h3 className="font-bold text-slate-900 text-xl mb-3">{title}</h3>
      <p className="text-slate-500 leading-relaxed">{desc}</p>
    </div>
  )
}