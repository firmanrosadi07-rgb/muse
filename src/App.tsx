import { useMemo, useState } from 'react'
import {
  ArrowRight,
  Bell,
  BriefcaseBusiness,
  Check,
  ClipboardList,
  Code2,
  Copy,
  Crown,
  Film,
  Grid2X2,
  House,
  Image as ImageIcon,
  LoaderCircle,
  MessageCircle,
  Mic,
  Search,
  SearchCheck,
  Settings,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  X,
  type LucideIcon,
} from 'lucide-react'
import './App.css'

type AgentMode = 'chat' | 'image' | 'video' | 'code' | 'voice' | 'research'
type Tab = 'home' | 'agents' | 'tasks' | 'profile'
type AgentCard = {
  id: AgentMode
  name: string
  description: string
  icon: LucideIcon
  categories: string[]
  enabledByDefault: boolean
}
type AgentResult = { name: string; initials: string; color: string; text: string }
type TaskResult = {
  id: string
  title: string
  mode: AgentMode | 'team'
  answer: string
  agents: AgentResult[]
  createdAt: string
}

const agentCards: AgentCard[] = [
  { id: 'chat', name: 'Chat Agent', description: 'Asisten chat & ide cerdas', icon: MessageCircle, categories: ['Konten', 'Bisnis'], enabledByDefault: true },
  { id: 'image', name: 'Image Agent', description: 'Konsep & prompt gambar AI', icon: ImageIcon, categories: ['Konten'], enabledByDefault: true },
  { id: 'video', name: 'Video Agent', description: 'Script & storyboard video', icon: Film, categories: ['Konten'], enabledByDefault: true },
  { id: 'code', name: 'Code Agent', description: 'Tulis & debug kode', icon: Code2, categories: ['Coding'], enabledByDefault: true },
  { id: 'voice', name: 'Voice Agent', description: 'Naskah untuk suara natural', icon: Mic, categories: ['Konten'], enabledByDefault: false },
  { id: 'research', name: 'Research Agent', description: 'Riset & analisis informasi', icon: SearchCheck, categories: ['Bisnis', 'Coding'], enabledByDefault: true },
]

const categories = ['Semua', 'Konten', 'Bisnis', 'Coding', 'Reset']
const modelOptions = [
  { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite' },
]

const timeLabel = () =>
  new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(new Date())

function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [category, setCategory] = useState('Semua')
  const [query, setQuery] = useState('')
  const [enabled, setEnabled] = useState<Record<AgentMode, boolean>>(
    Object.fromEntries(agentCards.map((agent) => [agent.id, agent.enabledByDefault])) as Record<AgentMode, boolean>,
  )
  const [model, setModel] = useState(() => localStorage.getItem('muse-model-v2') || 'gemini-3.8-flash')
  const [taskMode, setTaskMode] = useState<AgentMode | 'team' | null>(null)
  const [taskPrompt, setTaskPrompt] = useState('')
  const [taskError, setTaskError] = useState('')
  const [loading, setLoading] = useState(false)
  const [tasks, setTasks] = useState<TaskResult[]>([])
  const [currentTask, setCurrentTask] = useState<TaskResult | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [toast, setToast] = useState('')

  const activeAgentCount = Object.values(enabled).filter(Boolean).length
  const visibleAgents = useMemo(
    () => agentCards.filter((agent) => {
      const matchesCategory = category === 'Semua' || agent.categories.includes(category)
      const matchesSearch = `${agent.name} ${agent.description}`.toLowerCase().includes(query.toLowerCase())
      return matchesCategory && matchesSearch
    }),
    [category, query],
  )

  const notify = (text: string) => {
    setToast(text)
    window.setTimeout(() => setToast(''), 3000)
  }

  const openTask = (mode: AgentMode | 'team') => {
    setTaskMode(mode)
    setTaskPrompt('')
    setTaskError('')
  }

  const launchTask = async () => {
    const prompt = taskPrompt.trim()
    if (!prompt || !taskMode || loading) return
    setLoading(true)
    setTaskError('')

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: prompt,
          model,
          mode: taskMode,
          enabledAgents: Object.entries(enabled).filter(([, isEnabled]) => isEnabled).map(([id]) => id),
        }),
      })
      let data: { answer?: string; agents?: AgentResult[]; error?: string }
      try {
        data = (await response.json()) as typeof data
      } catch {
        throw new Error(
          response.status === 404
            ? 'Backend AI belum tersedia. Deploy aplikasi ke Vercel untuk mengaktifkan agen.'
            : `Server mengembalikan respons yang tidak valid (${response.status}).`,
        )
      }
      if (!response.ok) throw new Error(data.error || `Permintaan gagal (${response.status}).`)
      if (!data.answer || !Array.isArray(data.agents)) throw new Error('Respons AI tidak lengkap. Coba lagi.')

      const result: TaskResult = {
        id: crypto.randomUUID(),
        title: prompt,
        mode: taskMode,
        answer: data.answer,
        agents: data.agents,
        createdAt: timeLabel(),
      }
      setTasks((previous) => [result, ...previous])
      setCurrentTask(result)
      setTaskMode(null)
      setShowResult(true)
    } catch (error) {
      setTaskError(error instanceof Error ? error.message : 'Terjadi kesalahan saat menghubungi AI.')
    } finally {
      setLoading(false)
    }
  }

  const copyText = async (value: string, message = 'Teks disalin.') => {
    try {
      await navigator.clipboard.writeText(value)
      notify(message)
    } catch {
      notify('Browser tidak mengizinkan menyalin teks.')
    }
  }

  const toggleAgent = (id: AgentMode) =>
    setEnabled((current) => ({ ...current, [id]: !current[id] }))

  const resetFilters = () => {
    setCategory('Semua')
    setQuery('')
    notify('Filter direset.')
  }

  return (
    <main className="muse-app">
      <div className="app-frame">
        <header className="mobile-header">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40">
                <path d="M20 4 34 12v16L20 36 6 28V12L20 4Z M20 4v8m14 0-8 4m8 12-8-4m-6 12v-8M6 28l8-4m-8-12 8 4m12 0-6-4-6 4v8l6 4 6-4v-8Zm-12 0 6 4 6-4m-12 8 6-4 6 4m-6-8v8" />
                <circle cx="20" cy="4" r="1.4" /><circle cx="34" cy="12" r="1.4" /><circle cx="34" cy="28" r="1.4" /><circle cx="20" cy="36" r="1.4" /><circle cx="6" cy="28" r="1.4" /><circle cx="6" cy="12" r="1.4" />
              </svg>
            </div>
            <div><strong>MULTI AGEN <span>AI</span></strong><small>Satu aplikasi, banyak kecerdasan</small></div>
          </div>
          <div className="header-actions">
            <button className="round-action notification-button" aria-label="Notifikasi" onClick={() => notify('Belum ada notifikasi baru.')}><Bell size={18} /><i /></button>
            <button className="round-action crown-button" aria-label="Fitur Pro" onClick={() => notify('Fitur Pro segera hadir.')}><Crown size={19} /></button>
          </div>
        </header>

        {tab === 'home' || tab === 'agents' ? (
          <div className="home-content">
            {tab === 'home' && <section className="hero-card">
              <div className="hero-copy">
                <p className="eyebrow">RUANG KERJA AI</p>
                <h1>Halo, Creator <span>♛</span></h1>
                <p>Siap bekerja lebih cerdas hari ini?</p>
                <button className="upgrade-button" onClick={() => notify('Fitur Pro segera hadir.')}><Sparkles size={14} fill="currentColor" /> Upgrade ke PRO</button>
              </div>
              <div className="brain-art" aria-hidden="true">
                <svg viewBox="0 0 190 155">
                  <defs><linearGradient id="brainGlow" x1="0" x2="1"><stop stopColor="#df8aff" /><stop offset="1" stopColor="#ffcc69" /></linearGradient></defs>
                  <path className="brain-outline" d="M93 35c-10-17-31-13-34 3-16-3-25 12-17 25-13 10-8 28 5 32-4 16 9 27 23 22 7 13 22 12 29 1V40c-2-3-4-4-6-5Zm5 5c10-17 31-13 34 3 16-3 25 12 17 25 13 10 8 28-5 32 4 16-9 27-23 22-7 13-22 12-29 1" />
                  <path className="brain-line" d="M63 47c11 0 17 8 14 17m-31 1c11-2 18 3 19 12m-16 11c10-5 20-1 23 7m-5-41c4 5 4 11 1 16m-1 22c7-2 13 1 17 7m46-52c-11 0-17 8-14 17m31 1c-11-2-18 3-19 12m16 11c-10-5-20-1-23 7m5-41c-4 5-4 11-1 16m1 22c-7-2-13 1-17 7M95 41v81" />
                  <circle cx="36" cy="32" r="5" /><circle cx="154" cy="31" r="4" /><circle cx="160" cy="105" r="5" /><circle cx="45" cy="116" r="3" /><path className="orbit" d="M25 89c8-43 38-67 72-67 35 0 61 24 70 58M31 125c24 16 55 22 84 14" />
                  <path className="spark-path" d="m25 42 3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Zm141 23 2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5Z" />
                </svg>
                <span className="brain-tag tag-one">AI</span><span className="brain-tag tag-two">✦</span>
              </div>
              <div className="active-indicator"><span /> {activeAgentCount} Agen Aktif</div>
            </section>}

            {tab === 'agents' && <div className="section-heading"><div><p className="eyebrow">RUANG KERJA</p><h1>Semua Agen AI</h1></div><span className="active-count">{activeAgentCount} aktif</span></div>}

            <section className="agent-discovery">
              <div className="search-row">
                <label className="search-box"><Search size={18} /><input aria-label="Cari agen AI" placeholder="Cari agen AI..." value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button aria-label="Hapus pencarian" onClick={() => setQuery('')}><X size={15} /></button>}</label>
                <button className="filter-button" aria-label="Reset filter" onClick={resetFilters}><SlidersHorizontal size={18} /></button>
              </div>
              <div className="category-row">
                {categories.map((item) => <button key={item} className={`category-chip ${category === item ? 'selected' : ''}`} onClick={() => item === 'Reset' ? resetFilters() : setCategory(item)}>{item}</button>)}
              </div>
              <div className="section-heading popular-heading">
                <h2>{tab === 'agents' ? 'Semua Agen AI' : 'Agen AI Populer'}</h2>
                <button onClick={() => setTab('agents')}>Lihat Semua <ArrowRight size={14} /></button>
              </div>
              <div className="agent-grid">
                {visibleAgents.map((agent) => {
                  const Icon = agent.icon
                  return (
                    <article className="agent-card" key={agent.id} onClick={() => enabled[agent.id] ? openTask(agent.id) : notify(`Aktifkan ${agent.name} terlebih dahulu.`)}>
                      <div className={`agent-icon icon-${agent.id}`}><Icon size={22} strokeWidth={2.1} /></div>
                      <div className="agent-card-copy"><h3>{agent.name}</h3><p>{agent.description}</p></div>
                      <button className={`toggle ${enabled[agent.id] ? 'on' : ''}`} role="switch" aria-checked={enabled[agent.id]} aria-label={`${enabled[agent.id] ? 'Nonaktifkan' : 'Aktifkan'} ${agent.name}`} onClick={(event) => { event.stopPropagation(); toggleAgent(agent.id) }}><span /></button>
                    </article>
                  )
                })}
                {!visibleAgents.length && <p className="no-agents">Tidak ada agen yang cocok dengan pencarian.</p>}
              </div>
            </section>

            <section className="team-callout">
              <div className="team-top">
                <div><h2>Semua Agen Bekerja</h2><div className="avatar-stack"><span className="stack-avatar avatar-atlas">A</span><span className="stack-avatar avatar-nova">N</span><span className="stack-avatar avatar-sage">S</span><span className="stack-avatar avatar-muse">M</span></div></div>
                <button className="start-all-button" onClick={() => openTask('team')} disabled={activeAgentCount === 0}>Mulai Semua Agen <ArrowRight size={15} /></button>
              </div>
              <p>{tasks.length} tugas {tasks.length === 1 ? 'selesai' : 'sedang berjalan'}</p>
              <div className="team-progress"><span style={{ width: `${tasks.length ? 68 : 18}%` }} /></div>
            </section>
          </div>
        ) : tab === 'tasks' ? (
          <section className="page-content">
            <div className="section-heading"><div><p className="eyebrow">RUANG KERJA</p><h1>Tugas Saya</h1></div><button className="mini-add" onClick={() => openTask('team')}>+ Tugas baru</button></div>
            {tasks.length ? <div className="task-list">{tasks.map((task) => <button className="task-row" key={task.id} onClick={() => { setCurrentTask(task); setShowResult(true) }}><div className="task-check"><Check size={16} /></div><div><strong>{task.title}</strong><small>{task.agents.length} agen · {task.createdAt}</small></div><ArrowRight size={16} /></button>)}</div> : <div className="empty-state"><div className="empty-icon"><ClipboardList size={24} /></div><h2>Belum ada tugas</h2><p>Mulai semua agen untuk mendapatkan analisis dari tim AI.</p><button className="start-all-button" onClick={() => openTask('team')}>Mulai Semua Agen <ArrowRight size={15} /></button></div>}
          </section>
        ) : (
          <section className="page-content profile-content">
            <div className="profile-hero"><div className="profile-picture">FR</div><div><p className="eyebrow">AKUN PERSONAL</p><h1>Creator</h1><p>Workspace Multi Agen AI</p></div></div>
            <div className="settings-card"><div className="settings-row"><div className="settings-glyph"><Settings size={17} /></div><div><strong>Model AI</strong><small>Pilih model untuk semua agen</small></div></div><select aria-label="Pilih model AI" value={model} onChange={(event) => { setModel(event.target.value); localStorage.setItem('muse-model-v2', event.target.value) }}>{modelOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select></div>
            <div className="settings-card"><div className="settings-row"><div className="settings-glyph"><BriefcaseBusiness size={17} /></div><div><strong>Keamanan API</strong><small>API key disimpan aman di server</small></div><Check size={17} className="secure-check" /></div></div>
            <p className="profile-footnote">Muse memberi analisis dan rekomendasi. Agen belum menjalankan aksi di aplikasi atau layanan eksternal.</p>
          </section>
        )}

        <nav className="bottom-nav" aria-label="Navigasi">
          <button className={tab === 'home' ? 'active' : ''} onClick={() => setTab('home')}><House size={19} /><span>Beranda</span></button>
          <button className={tab === 'agents' ? 'active' : ''} onClick={() => setTab('agents')}><Grid2X2 size={19} /><span>Agen</span></button>
          <button className="ai-tab" aria-label="Mulai tugas AI" onClick={() => openTask('team')}><span><Sparkles size={24} /></span><small>AI</small></button>
          <button className={tab === 'tasks' ? 'active' : ''} onClick={() => setTab('tasks')}><ClipboardList size={19} /><span>Tugas</span></button>
          <button className={tab === 'profile' ? 'active' : ''} onClick={() => setTab('profile')}><UserRound size={19} /><span>Profil</span></button>
        </nav>

        {taskMode && <div className="modal-backdrop" role="presentation" onClick={() => !loading && setTaskMode(null)}>
          <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-title" onClick={(event) => event.stopPropagation()}>
            <div className="modal-top"><div className="modal-icon"><Sparkles size={19} /></div><button className="close-button" aria-label="Tutup" onClick={() => !loading && setTaskMode(null)} disabled={loading}><X size={19} /></button></div>
            <p className="eyebrow">{taskMode === 'team' ? 'KOLABORASI MULTI AGEN' : 'AGEN AI'}</p>
            <h2 id="task-title">{taskMode === 'team' ? 'Apa yang ingin kamu kerjakan?' : `Mulai ${agentCards.find((agent) => agent.id === taskMode)?.name}`}</h2>
            <p className="modal-description">{taskMode === 'team' ? `${activeAgentCount} agen aktif akan menganalisis tugas secara paralel.` : agentCards.find((agent) => agent.id === taskMode)?.description}</p>
            <textarea className="task-input" autoFocus placeholder="Jelaskan tugasmu dengan detail..." value={taskPrompt} onChange={(event) => setTaskPrompt(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void launchTask() } }} disabled={loading} />
            {taskError && <p className="task-error" role="alert">{taskError}</p>}
            <div className="task-modal-footer"><span>AI dapat membuat analisis, ide, dan rekomendasi.</span><button className="start-task-button" onClick={() => void launchTask()} disabled={!taskPrompt.trim() || loading}>{loading ? <><LoaderCircle size={16} className="spin" /> Memproses</> : <>Mulai <ArrowRight size={16} /></>}</button></div>
          </section>
        </div>}

        {showResult && currentTask && <div className="modal-backdrop result-backdrop" role="presentation" onClick={() => setShowResult(false)}>
          <section className="result-modal" role="dialog" aria-modal="true" aria-labelledby="result-title" onClick={(event) => event.stopPropagation()}>
            <div className="result-heading"><div><p className="eyebrow">HASIL TIM AI · {currentTask.createdAt}</p><h2 id="result-title">{currentTask.title}</h2></div><button className="close-button" aria-label="Tutup hasil" onClick={() => setShowResult(false)}><X size={19} /></button></div>
            <div className="result-answer"><div className="result-avatar"><Sparkles size={16} /></div><div><strong>Muse · Ringkasan</strong><p>{currentTask.answer}</p></div></div>
            <div className="result-agents"><h3>Analisis agen</h3>{currentTask.agents.map((agent) => <details className="result-agent" key={agent.name}><summary><span className="result-agent-avatar" style={{ background: agent.color }}>{agent.initials}</span><strong>{agent.name}</strong><span>Lihat analisis</span></summary><p>{agent.text}</p></details>)}</div>
            <div className="result-actions"><button className="copy-result" onClick={() => void copyText(currentTask.answer, 'Ringkasan disalin.')}><Copy size={15} /> Salin ringkasan</button><button className="start-task-button" onClick={() => { setShowResult(false); openTask('team') }}>Tugas baru <ArrowRight size={15} /></button></div>
          </section>
        </div>}

        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </main>
  )
}

export default App
