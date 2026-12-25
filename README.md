# Muse

Muse is a multi-agent AI workspace. Atlas (research), Nova (creative), and Sage (strategy) analyze a prompt in parallel; Muse combines their work into a final answer.

## Run locally

```sh
npm install
vercel dev
```

Link the project with `vercel link`, then add the local environment secret with `vercel env add GEMINI_API_KEY development` before starting the Vercel dev server.

## Deploy to Vercel

1. Import `firmanrosadi07-rgb/muse` at [vercel.com/new](https://vercel.com/new).
2. Add `GEMINI_API_KEY` in **Project Settings → Environment Variables**. Keep it server-side; never add it to Vite variables or commit it.
3. Deploy. The endpoint uses the free Google Gemini API (OpenAI-compatible endpoint) and supports `gemini-3.8-flash` and `gemini-3.5-flash-lite`; the former is the default. Get a free key at Google AI Studio (https://aistudio.google.com).

The specialist agents provide analysis and recommendations in chat. They do not execute actions in external services.
