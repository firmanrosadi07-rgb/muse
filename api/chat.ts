type ChatMessage = { role: 'user' | 'assistant'; content: string }
type ChatRequest = { message?: unknown; history?: unknown; model?: unknown; mode?: unknown; enabledAgents?: unknown }
type ApiRequest = { method?: string; body?: ChatRequest }
type ApiRequestWithHeaders = ApiRequest & { headers?: Record<string, string | string[] | undefined> }
type ApiResponse = {
  status: (code: number) => ApiResponse
  json: (data: unknown) => void
}

const specialists = [
  {
    name: 'Atlas',
    initials: 'AT',
    color: '#2f80ed',
    role: 'Research analyst. Identify relevant facts, assumptions, risks, and useful questions.',
  },
  {
    name: 'Nova',
    initials: 'NO',
    color: '#f59e0b',
    role: 'Creative thinker. Offer original ideas, alternatives, and concrete examples.',
  },
  {
    name: 'Sage',
    initials: 'SA',
    color: '#18a058',
    role: 'Strategist. Turn the request into practical priorities and actionable next steps.',
  },
] as const

const allowedModels = new Set(['gemini-3.8-flash', 'gemini-3.5-flash-lite'])
const allowedAgents = new Set(['chat', 'image', 'video', 'code', 'voice', 'research'])
const taskInstructions: Record<string, string> = {
  chat: 'Respond conversationally and helpfully.',
  image: 'Create a detailed visual concept and image-generation prompt. Be clear that you produce text prompts, not image files.',
  video: 'Create a practical video script and storyboard with scenes, timings, and narration.',
  code: 'Solve the coding request with correct code, explain key choices, and mention assumptions.',
  voice: 'Write natural spoken-word copy with delivery and pacing notes. Do not claim to generate an audio recording.',
  research: 'Provide a structured research-style analysis. Separate established information from assumptions and suggest what needs verification.',
  team: 'Collaborate across research, creative, and strategy perspectives, then provide the clearest practical result.',
}
const requestsByIp = new Map<string, number[]>()
const rateLimit = 10
const rateWindowMs = 60_000

async function askModel(
  apiKey: string,
  model: string,
  messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>,
) {
  const response = await fetch('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ model, messages, max_completion_tokens: 600 }),
    signal: AbortSignal.timeout(60_000),
  })

  if (!response.ok) {
    const details = await response.text()
    throw new Error(`Gemini returned ${response.status}: ${details.slice(0, 300)}`)
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string | null } }>
  }
  const answer = data.choices?.[0]?.message?.content?.trim()
  if (!answer) throw new Error('Gemini returned an empty response.')
  return answer
}

export default async function handler(req: ApiRequestWithHeaders, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' })
    return
  }

  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    res.status(503).json({ error: 'AI belum dikonfigurasi. Tambahkan GEMINI_API_KEY di Vercel Project Settings → Environment Variables.' })
    return
  }

  const forwardedFor = req.headers?.['x-forwarded-for']
  const ip = (Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor)
    ?.split(',')
    .at(-1)
    ?.trim() || 'unknown'
  const now = Date.now()
  const recentRequests = (requestsByIp.get(ip) ?? []).filter((timestamp) => now - timestamp < rateWindowMs)
  if (recentRequests.length >= rateLimit) {
    res.status(429).json({ error: 'Terlalu banyak permintaan. Tunggu sebentar lalu coba lagi.' })
    return
  }
  recentRequests.push(now)
  requestsByIp.set(ip, recentRequests)
  if (requestsByIp.size > 1_000) {
    for (const [key, timestamps] of requestsByIp) {
      if (timestamps.every((timestamp) => now - timestamp >= rateWindowMs)) requestsByIp.delete(key)
    }
  }

  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : ''
  if (!message || message.length > 8_000) {
    res.status(400).json({ error: 'Pesan wajib diisi dan maksimal 8.000 karakter.' })
    return
  }

  const historyInput = Array.isArray(req.body?.history) ? req.body.history : []
  const history: ChatMessage[] = historyInput.slice(-8).flatMap((item) => {
    if (!item || typeof item !== 'object') return []
    const candidate = item as Record<string, unknown>
    if (
      (candidate.role !== 'user' && candidate.role !== 'assistant') ||
      typeof candidate.content !== 'string'
    ) return []
    return [{ role: candidate.role, content: candidate.content.slice(0, 2_000) }]
  })

  const requestedModel = typeof req.body?.model === 'string' ? req.body.model : ''
  const model = allowedModels.has(requestedModel) ? requestedModel : 'gemini-3.8-flash'
  const requestedMode = typeof req.body?.mode === 'string' ? req.body.mode : 'team'
  const modeInstruction = taskInstructions[requestedMode] ?? taskInstructions.team
  const enabledAgents = Array.isArray(req.body?.enabledAgents)
    ? req.body.enabledAgents.filter((agent): agent is string => typeof agent === 'string' && allowedAgents.has(agent))
    : []
  if (!enabledAgents.length) {
    res.status(400).json({ error: 'Aktifkan minimal satu agen sebelum memulai tugas.' })
    return
  }
  const enabledAgentsInstruction = `Available agent capabilities: ${enabledAgents.join(', ')}. Do not perform work outside these enabled capabilities; if the user asks for a disabled capability, explain it is not active.`
  const conversation = [...history, { role: 'user' as const, content: message }]

  try {
    const analyses = await Promise.all(
      specialists.map(async (agent) => ({
        ...agent,
        text: await askModel(apiKey, model, [
          {
            role: 'system',
            content: `You are ${agent.name}, a member of the Muse AI team. ${agent.role} ${modeInstruction} ${enabledAgentsInstruction} Answer the user's request directly and concisely. State uncertainty rather than invent facts. You can provide advice and plans, but cannot claim to perform actions outside this chat.`,
          },
          ...conversation,
        ]),
      })),
    )

    const answer = await askModel(apiKey, model, [
      {
        role: 'system',
        content: `You are Muse, an orchestrator. ${modeInstruction} ${enabledAgentsInstruction} Synthesize the specialist perspectives into one clear, useful response in the user’s language. Resolve duplication, flag meaningful disagreement or uncertainty, and give concrete next steps. Do not claim to have taken external actions.`,
      },
      ...conversation,
      {
        role: 'assistant',
        content: `Specialist analyses:\n${analyses.map((agent) => `${agent.name}: ${agent.text}`).join('\n\n')}`,
      },
    ])

    res.status(200).json({ answer, agents: analyses })
  } catch (error) {
    const messageText = error instanceof Error ? error.message : 'Unknown AI service error.'
    console.error('Muse AI request failed:', messageText)
    res.status(502).json({ error: 'Permintaan AI gagal. Periksa API key, kuota/provider Gemini, lalu coba lagi.' })
  }
}
