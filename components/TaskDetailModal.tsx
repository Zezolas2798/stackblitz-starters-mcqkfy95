'use client'

import { useEffect, useState, useRef } from 'react'
import { supabase } from '@/lib/supabaseClient'
import { X, User, Calendar, Send, MessageSquare, Briefcase, ChevronRight } from 'lucide-react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { formatDateUTC } from '@/lib/utils'

type TaskDetailModalProps = {
  taskId: string
  onClose: () => void
  onUpdate: () => void 
}

export function TaskDetailModal({ taskId, onClose, onUpdate }: TaskDetailModalProps) {
  const [task, setTask] = useState<any>(null)
  const [profiles, setProfiles] = useState<any[]>([])
  const [comments, setComments] = useState<any[]>([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const commentsEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser()
      setCurrentUser(user)

      const { data: taskData } = await supabase
        .from('tasks')
        .select(`*, demands ( title ), profiles ( id, full_name, avatar_url )`)
        .eq('id', taskId)
        .single()
      
      setTask(taskData)
      fetchComments()

      const { data: profilesData } = await supabase
        .from('profiles')
        .select('id, full_name, area')
        .order('full_name')
      
      setProfiles(profilesData || [])
      setLoading(false)
    }

    fetchData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId])

  const fetchComments = async () => {
    const { data } = await supabase
      .from('task_comments')
      .select(`*, profiles ( full_name, avatar_url )`)
      .eq('task_id', taskId)
      .order('created_at', { ascending: true })
    setComments(data || [])
    setTimeout(() => commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  const handleAssign = async (userId: string) => {
    const { error } = await supabase.from('tasks').update({ assignee_id: userId === 'null' ? null : userId }).eq('id', taskId)
    if (!error) {
      setTask({ ...task, assignee_id: userId === 'null' ? null : userId })
      onUpdate()
    } else {
      alert("Erro ao atribuir membro.")
    }
  }

  const handleSendComment = async () => {
    if (!newComment.trim()) return
    const fakeAuthorId = profiles.length > 0 ? profiles[0].id : null
    const authorId = currentUser?.id || fakeAuthorId

    if (!authorId) {
      alert("Erro: Não há membros cadastrados para atribuir o comentário.")
      return
    }

    const { error } = await supabase.from('task_comments').insert({
      task_id: taskId,
      user_id: authorId,
      content: newComment
    })

    if (!error) {
      setNewComment('')
      fetchComments()
    } else {
      console.error(error)
      alert("Erro ao enviar comentário.")
    }
  }

  if (loading) return null

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-lg bg-white h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        
        <div className="p-6 border-b border-slate-100 flex items-start justify-between bg-slate-50/50">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
               <Briefcase size={12} />
               <span className="truncate max-w-[200px]">{task.demands?.title}</span>
               <ChevronRight size={12} />
               <span className="uppercase font-bold tracking-wider">{task.area}</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 leading-snug">{task.title}</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 rounded-full hover:bg-slate-100 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
                <User size={12} /> Responsável
              </label>
              <select 
                className="w-full text-sm border-slate-200 rounded-md py-2 px-2 bg-white focus:ring-primary focus:border-primary shadow-sm"
                value={task.assignee_id || 'null'}
                onChange={(e) => handleAssign(e.target.value)}
              >
                <option value="null">-- Não atribuído --</option>
                {profiles.map(p => (
                  <option key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-500 uppercase flex items-center gap-1">
                <Calendar size={12} /> Prazo Final
              </label>
              <div className={`text-sm font-medium py-2 px-3 rounded-md border ${
                task.due_date && new Date(task.due_date) < new Date() && task.status !== 'done'
                ? 'bg-red-50 text-red-700 border-red-100'
                : 'bg-slate-50 text-slate-700 border-slate-200'
              }`}>
                {formatDateUTC(task.due_date)}
              </div>
            </div>
          </div>

          <div className="bg-slate-50 p-4 rounded-lg border border-slate-100">
            <h3 className="text-xs font-bold text-slate-500 uppercase mb-2">Instruções</h3>
            <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {task.description || "Sem descrição detalhada."}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <MessageSquare size={16} className="text-slate-400" />
              Comentários
            </h3>
            
            <div className="bg-slate-50 rounded-lg border border-slate-200 flex flex-col h-[300px]">
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {comments.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 text-xs">
                    Nenhum comentário ainda.
                  </div>
                ) : (
                  comments.map(c => (
                    <div key={c.id} className="flex gap-3">
                      <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-700 flex-shrink-0">
                        {c.profiles?.full_name?.substring(0,2).toUpperCase() || 'U'}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-slate-700">{c.profiles?.full_name || 'Usuário'}</span>
                          <span className="text-[10px] text-slate-400">
                            {format(new Date(c.created_at), "dd/MM HH:mm")}
                          </span>
                        </div>
                        <p className="text-sm text-slate-600 bg-white p-2 rounded-md border border-slate-100 shadow-sm inline-block">
                          {c.content}
                        </p>
                      </div>
                    </div>
                  ))
                )}
                <div ref={commentsEndRef} />
              </div>

              <div className="p-3 bg-white border-t border-slate-200 rounded-b-lg flex gap-2">
                <input 
                  type="text"
                  placeholder="Escreva um comentário..."
                  className="flex-1 text-sm border-slate-200 rounded-md focus:ring-primary focus:border-primary px-3 py-2 outline-none"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendComment()}
                />
                <button 
                  onClick={handleSendComment}
                  disabled={!newComment.trim()}
                  className="bg-slate-900 text-white p-2 rounded-md hover:bg-primary disabled:opacity-50 transition-colors"
                >
                  <Send size={16} />
                </button>
              </div>

            </div>
          </div>

        </div>
      </div>
    </div>
  )
}