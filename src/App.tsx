import { useState } from 'react'
import { Archive, ArrowUp, Bot, ChevronDown, Clock3, Code2, FolderKanban, Inbox, LayoutGrid, Menu, MoreHorizontal, Paperclip, Plus, Search, Settings, Sparkles, Users, X } from 'lucide-react'
import './App.css'

type Message = { agent: string; initials: string; color: string; text: string; time: string }

const agents = [
  { name: 'Muse', role: 'Orchestrator', initials: 'MU', color: '#7256f7', status: 'active' },
  { name: 'Atlas', role: 'Research', initials: 'AT', color: '#2f80ed', status: 'active' },
  { name: 'Nova', role: 'Creative', initials: 'NO', color: '#f59e0b', status: 'idle' },
  { name: 'Sage', role: 'Strategy', initials: 'SA', color: '#18a058', status: 'idle' },
]

function App() {
  const [activeAgent, setActiveAgent] = useState('Muse')
  const [showAgents, setShowAgents] = useState(false)
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    { agent: 'Muse', initials: 'MU', color: '#7256f7', time: '10:24', text: 'I have created an initial brief from your request. Atlas is gathering the latest market signals while Sage prepares the positioning options.' },
    { agent: 'Atlas', initials: 'AT', color: '#2f80ed', time: '10:27', text: 'Research is complete. I found three recurring themes: collaborative creation, faster iteration, and a strong preference for calm, focused interfaces.' },
  ])

  const sendMessage = () => {
    const text = draft.trim()
    if (!text) return
    setMessages((current) => [...current, { agent: 'You', initials: 'YO', color: '#17191d', text, time: 'Now' }])
    setDraft('')
  }

  return (
    <main className="app-shell">
      <aside className={`sidebar ${showAgents ? 'sidebar-open' : ''}`}>
        <div className="brand-row">
          <div className="brand"><div className="brand-mark"><Sparkles size={17} /></div><span>Muse</span></div>
          <button className="icon-button close-sidebar" onClick={() => setShowAgents(false)} aria-label="Close sidebar"><X size={18} /></button>
        </div>
        <button className="new-task"><Plus size={16} /><span>New task</span><kbd>N</kbd></button>
        <nav className="main-nav" aria-label="Main navigation">
          <button className="nav-item active"><Inbox size={17} /><span>Inbox</span><b>4</b></button>
          <button className="nav-item"><FolderKanban size={17} /><span>Projects</span></button>
          <button className="nav-item"><LayoutGrid size={17} /><span>Library</span></button>
        </nav>
        <div className="agents-header"><span>Agents</span><button className="icon-button" aria-label="Add agent"><Plus size={15} /></button></div>
        <div className="agent-list">
          {agents.map((agent) => (
            <button className={`agent-row ${activeAgent === agent.name ? 'selected' : ''}`} key={agent.name} onClick={() => setActiveAgent(agent.name)}>
              <div className="agent-avatar" style={{ background: agent.color }}>{agent.initials}</div>
              <div className="agent-copy"><strong>{agent.name}</strong><small>{agent.role}</small></div>
              <span className={`status ${agent.status}`} />
            </button>
          ))}
        </div>
        <div className="sidebar-footer">
          <button className="nav-item"><Archive size={17} /><span>Archive</span></button>
          <button className="profile"><div className="profile-avatar">FR</div><div><strong>Firman R.</strong><small>Personal workspace</small></div><MoreHorizontal size={16} /></button>
        </div>
      </aside>
      {showAgents && <button className="backdrop" aria-label="Close menu" onClick={() => setShowAgents(false)} />}

      <section className="workspace">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setShowAgents(true)} aria-label="Open sidebar"><Menu size={19} /></button>
          <div className="breadcrumbs"><span>Projects</span><span>/</span><strong>Website redesign</strong></div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Search"><Search size={18} /></button>
            <button className="icon-button" aria-label="Settings"><Settings size={18} /></button>
            <button className="share-button"><Users size={15} /> Share</button>
          </div>
        </header>
        <div className="project-header">
          <div><div className="project-label"><span className="project-dot" /> IN PROGRESS</div><h1>Website redesign</h1></div>
          <button className="more-button" aria-label="More options"><MoreHorizontal size={20} /></button>
        </div>

        <div className="content-grid">
          <section className="conversation">
            <div className="conversation-head">
              <div className="conversation-title"><div className="agent-avatar muse">MU</div><div><strong>{activeAgent}</strong><small><span /> Active now</small></div></div>
              <button className="model-button">Muse 2.0 <ChevronDown size={14} /></button>
            </div>
            <div className="messages">
              <div className="date-divider"><span>Today</span></div>
              {messages.map((message, index) => (
                <article className="message" key={`${message.agent}-${index}`}>
                  <div className="message-avatar" style={{ background: message.color }}>{message.initials}</div>
                  <div className="message-body"><div className="message-meta"><strong>{message.agent}</strong><time>{message.time}</time></div><p>{message.text}</p></div>
                </article>
              ))}
              <div className="working-card"><div className="working-icon"><Bot size={17} /></div><div><strong>Atlas is working</strong><p>Analyzing competitor positioning and user interviews</p></div><span className="working-pulse" /></div>
            </div>
            <div className="composer-wrap">
              <div className="composer">
                <textarea aria-label="Message" placeholder="Ask the team anything..." value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage() } }} />
                <div className="composer-actions"><div><button className="composer-tool" aria-label="Attach file"><Paperclip size={17} /></button></div><button className="send-button" onClick={sendMessage} aria-label="Send message"><ArrowUp size={17} /></button></div>
              </div>
            </div>
          </section>

          <aside className="details-panel">
            <div className="detail-tabs"><button className="active">Activity</button><button>Files</button></div>
            <div className="detail-section"><div className="section-title"><span>Progress</span><strong>68%</strong></div><div className="progress-track"><div /></div><div className="progress-stats"><div><strong>8</strong><span>Tasks</span></div><div><strong>5</strong><span>Done</span></div><div><strong>3</strong><span>Active</span></div></div></div>
            <div className="detail-section timeline-section">
              <div className="section-title"><span>Recent activity</span></div>
              <div className="timeline">
                <div className="timeline-item"><div className="timeline-avatar blue"><Code2 size={14} /></div><div><p><strong>Atlas</strong> created a research brief</p><time>12 min ago</time></div></div>
                <div className="timeline-item"><div className="timeline-avatar amber"><Sparkles size={14} /></div><div><p><strong>Nova</strong> proposed 3 directions</p><time>28 min ago</time></div></div>
                <div className="timeline-item"><div className="timeline-avatar green"><Clock3 size={14} /></div><div><p><strong>Sage</strong> completed the strategy review</p><time>1 hr ago</time></div></div>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </main>
  )
}

export default App
