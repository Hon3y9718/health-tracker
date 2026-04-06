# Umesh's Health Tracker 💪

A 60-day personal health tracker built with Next.js, Tailwind CSS, and Supabase.

## Features
- Daily checklist (sleep, fasting, medicines, exercise, food)
- Weight logging with chart
- 7-day habit grid
- Streak counter
- Full plan view with daily routine

## Setup

### 1. Supabase
1. Go to your Supabase project → SQL Editor
2. Run the contents of `supabase_schema.sql`
3. Copy your Project URL and anon key from Settings → API

### 2. Environment variables
```bash
cp .env.local.example .env.local
```
Fill in your Supabase URL and anon key.

### 3. Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000

## Deploy to Vercel

### Option A — Vercel CLI
```bash
npm i -g vercel
vercel
```

### Option B — GitHub + Vercel UI
1. Push this folder to a GitHub repo
2. Go to vercel.com → New Project → Import repo
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy!

## Medicine schedule
| Medicine | When | Frequency |
|---|---|---|
| A to Z NS Plus | After food at 12pm | Daily |
| Nurokind-Next | After food at 12pm | Daily |
| Uprise D3 60K | After food with milk | Every Monday x 10 weeks |
