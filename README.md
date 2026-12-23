# Muse

Muse is a multi-agent AI workspace. Atlas (research), Nova (creative), and Sage (strategy) analyze a prompt in parallel; Muse combines their work into a final answer.

## Run locally

```sh
npm install
vercel dev
```

Link the project with `vercel link`, then add the local environment secret with `vercel env add OPENAI_API_KEY development` before starting the Vercel dev server.

## Deploy to Vercel

1. Import `firmanrosadi07-rgb/muse` at [vercel.com/new](https://vercel.com/new).
2. Add `OPENAI_API_KEY` in **Project Settings → Environment Variables**. Keep it server-side; never add it to Vite variables or commit it.
3. Deploy. The endpoint supports `gpt-4o-mini` and `gpt-4.1-mini`; the former is the default.

The specialist agents provide analysis and recommendations in chat. They do not execute actions in external services.
