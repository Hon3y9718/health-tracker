'use client'

import { useEffect, useState, useCallback } from 'react'
import { supabase, DailyLog } from '@/lib/supabase'
import { format, subDays, differenceInDays, parseISO } from 'date-fns'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts'

const START_DATE = '2026-04-07'
const TOTAL_DAYS = 60
const D3_DAY = 'Monday'

const CHECKS = [
  { key: 'sleep',        emoji: '😴', label: 'Slept by 11pm, woke 4–6am',   sub: '7 hrs quality sleep',           color: 'from-purple-400 to-purple-600',  bg: 'bg-purple-50',  border: 'border-purple-200' },
  { key: 'fasting',      emoji: '⏱️', label: 'Fasted 8pm → 12pm (16 hrs)',   sub: 'Only water / black tea / coffee', color: 'from-blue-400 to-blue-600',      bg: 'bg-blue-50',    border: 'border-blue-200' },
  { key: 'multivit',     emoji: '💊', label: 'A to Z NS Plus tablet',         sub: '1 tablet after food at 12pm',    color: 'from-green-400 to-green-600',    bg: 'bg-green-50',   border: 'border-green-200' },
  { key: 'b12',          emoji: '⚡', label: 'Nurokind-Next capsule',          sub: '1 capsule after food at 12pm',   color: 'from-yellow-400 to-orange-500',  bg: 'bg-yellow-50',  border: 'border-yellow-200' },
  { key: 'vitd',         emoji: '☀️', label: 'Uprise D3 60K (Mon only)',       sub: '1 capsule with milk after lunch', color: 'from-orange-400 to-red-500',     bg: 'bg-orange-50',  border: 'border-orange-200' },
  { key: 'exercise',     emoji: '🚶', label: 'Walk / exercise 20–30 mins',    sub: 'Any movement counts!',            color: 'from-teal-400 to-teal-600',      bg: 'bg-teal-50',    border: 'border-teal-200' },
  { key: 'no_oily_food', emoji: '🥗', label: 'Avoided oily & fatty food',     sub: 'Clean eating today',              color: 'from-pink-400 to-pink-600',      bg: 'bg-pink-50',    border: 'border-pink-200' },
]

type Tab = 'today' | 'progress' | 'plan'

function getDayNumber() {
  const today = new Date()
  const start = parseISO(START_DATE)
  const diff = differenceInDays(today, start) + 1
  return Math.max(1, Math.min(diff, TOTAL_DAYS))
}

function isMondayToday() {
  return format(new Date(), 'EEEE') === D3_DAY
}

function getMondaysCompleted(logs: DailyLog[]) {
  return logs.filter(l => {
    const day = format(parseISO(l.log_date), 'EEEE')
    return day === 'Monday' && l.vitd
  }).length
}

export default function HealthTracker() {
  const [tab, setTab] = useState<Tab>('today')
  const [todayLog, setTodayLog] = useState<DailyLog>({
    log_date: format(new Date(), 'yyyy-MM-dd'),
    sleep: false, fasting: false, multivit: false, b12: false,
    vitd: false, exercise: false, no_oily_food: false,
    weight_kg: null, notes: ''
  })
  const [allLogs, setAllLogs] = useState<DailyLog[]>([])
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [weightInput, setWeightInput] = useState('')
  const [celebrateKey, setCelebrateKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const todayStr = format(new Date(), 'yyyy-MM-dd')
  const dayNumber = getDayNumber()
  const isMonday = isMondayToday()

  const fetchLogs = useCallback(async () => {
    const { data } = await supabase
      .from('daily_logs')
      .select('*')
      .order('log_date', { ascending: false })
      .limit(70)
    if (data) {
      setAllLogs(data)
      const today = data.find(l => l.log_date === todayStr)
      if (today) {
        setTodayLog(today)
        if (today.weight_kg) setWeightInput(String(today.weight_kg))
      }
    }
    setLoading(false)
  }, [todayStr])

  useEffect(() => { fetchLogs() }, [fetchLogs])

  const toggle = async (key: string) => {
    if (key === 'vitd' && !isMonday) return
    const updated = { ...todayLog, [key]: !todayLog[key as keyof DailyLog] }
    setTodayLog(updated as DailyLog)
    if (!todayLog[key as keyof DailyLog]) {
      setCelebrateKey(key)
      setTimeout(() => setCelebrateKey(null), 600)
    }
    await saveLog(updated as DailyLog)
  }

  const saveLog = async (log: DailyLog) => {
    setSaving(true)
    const payload = { ...log, weight_kg: weightInput ? parseFloat(weightInput) : null, updated_at: new Date().toISOString() }
    await supabase.from('daily_logs').upsert(payload, { onConflict: 'log_date' })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
    fetchLogs()
  }

  const saveWeight = async () => {
    const w = parseFloat(weightInput)
    if (isNaN(w) || w < 30 || w > 300) return
    await saveLog({ ...todayLog, weight_kg: w })
  }

  const checkedToday = CHECKS.filter(c => todayLog[c.key as keyof DailyLog]).length
  const totalPossible = isMonday ? CHECKS.length : CHECKS.length - 1
  const pct = Math.round((checkedToday / totalPossible) * 100)

  const streak = (() => {
    let s = 0
    for (let i = 0; i < 60; i++) {
      const d = format(subDays(new Date(), i), 'yyyy-MM-dd')
      const log = allLogs.find(l => l.log_date === d)
      if (!log) break
      const checks = [log.sleep, log.fasting, log.multivit, log.b12, log.exercise, log.no_oily_food]
      if (checks.every(Boolean)) s++
      else break
    }
    return s
  })()

  const weightData = [...allLogs]
    .filter(l => l.weight_kg)
    .sort((a, b) => a.log_date.localeCompare(b.log_date))
    .map(l => ({ date: format(parseISO(l.log_date), 'MMM d'), weight: l.weight_kg, day: differenceInDays(parseISO(l.log_date), parseISO(START_DATE)) + 1 }))

  const mondaysCompleted = getMondaysCompleted(allLogs)
  const totalLogs = allLogs.length

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-blue-50 to-pink-50">
      <div className="max-w-lg mx-auto px-4 py-6">

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-1">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Hey Umesh! 👋</h1>
              <p className="text-sm text-gray-500">{format(new Date(), 'EEEE, d MMMM yyyy')}</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Day {dayNumber}
              </div>
              <div className="text-xs text-gray-400">of {TOTAL_DAYS}</div>
            </div>
          </div>

          {/* Progress bar */}
          <div className="mt-3 bg-white rounded-2xl p-4 shadow-sm border border-purple-100">
            <div className="flex justify-between text-xs text-gray-500 mb-2">
              <span>60-day journey</span>
              <span>{Math.round((dayNumber / TOTAL_DAYS) * 100)}% complete</span>
            </div>
            <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-purple-500 to-blue-500 transition-all duration-500"
                style={{ width: `${(dayNumber / TOTAL_DAYS) * 100}%` }}
              />
            </div>
            <div className="flex gap-3 mt-3">
              <div className="flex items-center gap-1.5 text-xs text-gray-600">
                <span className="text-lg">🔥</span>
                <span><b>{streak}</b> day streak</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-600">
                <span className="text-lg">☀️</span>
                <span><b>{mondaysCompleted}/10</b> Vit D doses</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-gray-600">
                <span className="text-lg">📅</span>
                <span><b>{totalLogs}</b> days logged</span>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 bg-white rounded-2xl p-1.5 shadow-sm border border-gray-100">
          {(['today', 'progress', 'plan'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all capitalize ${
                tab === t
                  ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t === 'today' ? '✅ Today' : t === 'progress' ? '📈 Progress' : '📋 Plan'}
            </button>
          ))}
        </div>

        {loading && (
          <div className="text-center py-12 text-gray-400">Loading your data...</div>
        )}

        {/* TODAY TAB */}
        {!loading && tab === 'today' && (
          <div className="fade-in">
            {/* Today score */}
            <div className="mb-4 bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-gray-700">Today's score</span>
                <span className={`text-2xl font-bold ${pct === 100 ? 'text-green-500' : pct >= 70 ? 'text-blue-500' : 'text-orange-400'}`}>
                  {pct}%
                </span>
              </div>
              <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? 'bg-gradient-to-r from-green-400 to-teal-400' : 'bg-gradient-to-r from-purple-500 to-blue-500'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1.5">
                {pct === 100 ? '🎉 Perfect day! You crushed it!' : pct >= 70 ? '💪 Great going, keep it up!' : 'Come on, you can do this!'}
              </p>
            </div>

            {/* Checklist */}
            <div className="space-y-2.5 mb-5">
              {CHECKS.map(c => {
                const done = !!todayLog[c.key as keyof DailyLog]
                const disabled = c.key === 'vitd' && !isMonday
                return (
                  <button
                    key={c.key}
                    onClick={() => !disabled && toggle(c.key)}
                    disabled={disabled}
                    className={`w-full flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all duration-200 text-left
                      ${done ? `${c.bg} ${c.border} shadow-sm` : 'bg-white border-gray-100 hover:border-gray-200'}
                      ${disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer active:scale-[0.98]'}
                      ${celebrateKey === c.key ? 'pop' : ''}
                    `}
                  >
                    <span className="text-2xl">{c.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className={`text-sm font-semibold ${done ? 'text-gray-800' : 'text-gray-700'}`}>{c.label}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{disabled ? 'Only on Mondays' : c.sub}</div>
                    </div>
                    <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all
                      ${done ? `bg-gradient-to-br ${c.color} border-transparent` : 'border-gray-200'}`}
                    >
                      {done && <span className="text-white text-xs font-bold">✓</span>}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Weight log */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
              <p className="text-sm font-semibold text-gray-700 mb-3">⚖️ Log today's weight</p>
              <div className="flex gap-2">
                <input
                  type="number"
                  step="0.1"
                  min="30"
                  max="300"
                  value={weightInput}
                  onChange={e => setWeightInput(e.target.value)}
                  placeholder="e.g. 99.5"
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
                <span className="flex items-center text-sm text-gray-400 font-medium">kg</span>
                <button
                  onClick={saveWeight}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-blue-500 text-white text-sm font-semibold hover:opacity-90 active:scale-95 transition-all"
                >
                  Save
                </button>
              </div>
            </div>

            {/* Notes */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-4">
              <p className="text-sm font-semibold text-gray-700 mb-2">📝 Notes (optional)</p>
              <textarea
                value={todayLog.notes}
                onChange={e => setTodayLog({ ...todayLog, notes: e.target.value })}
                onBlur={() => saveLog(todayLog)}
                placeholder="How are you feeling today?"
                rows={2}
                className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 resize-none"
              />
            </div>

            {saving && <p className="text-center text-xs text-gray-400">Saving...</p>}
            {saved && <p className="text-center text-xs text-green-500">✓ Saved!</p>}
          </div>
        )}

        {/* PROGRESS TAB */}
        {!loading && tab === 'progress' && (
          <div className="fade-in space-y-4">
            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Current weight', value: weightData.length ? `${weightData[weightData.length - 1].weight} kg` : '—', emoji: '⚖️', color: 'from-purple-400 to-purple-600' },
                { label: 'Starting weight', value: weightData.length ? `${weightData[0].weight} kg` : '—', emoji: '📌', color: 'from-gray-400 to-gray-600' },
                { label: 'Weight lost', value: weightData.length >= 2 ? `${(Number(weightData[0].weight) - Number(weightData[weightData.length - 1].weight)).toFixed(1)} kg` : '—', emoji: '🎯', color: 'from-green-400 to-teal-500' },
                { label: 'Days logged', value: totalLogs, emoji: '📅', color: 'from-blue-400 to-blue-600' },
              ].map(s => (
                <div key={s.label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                  <div className="text-2xl mb-1">{s.emoji}</div>
                  <div className="text-xl font-bold text-gray-900">{s.value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Weight chart */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm font-semibold text-gray-700 mb-4">📉 Weight over time</p>
              {weightData.length >= 2 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={weightData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} interval="preserveStartEnd" />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} width={40} />
                    <Tooltip formatter={(v: number) => [`${v} kg`, 'Weight']} />
                    <Line type="monotone" dataKey="weight" stroke="#7c3aed" strokeWidth={2.5} dot={{ r: 4, fill: '#7c3aed' }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-40 flex items-center justify-center text-gray-300 text-sm">
                  Log your weight daily to see the chart!
                </div>
              )}
            </div>

            {/* Last 7 days habit grid */}
            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="text-sm font-semibold text-gray-700 mb-3">📊 Last 7 days</p>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr>
                      <td className="pb-2 text-gray-400 font-medium">Habit</td>
                      {Array.from({ length: 7 }).map((_, i) => {
                        const d = subDays(new Date(), 6 - i)
                        return <td key={i} className="pb-2 text-center text-gray-400 font-medium">{format(d, 'EEE')}</td>
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {CHECKS.map(c => (
                      <tr key={c.key}>
                        <td className="py-1 pr-2 text-gray-600 whitespace-nowrap">{c.emoji} {c.key === 'no_oily_food' ? 'Clean food' : c.key === 'multivit' ? 'Multivit' : c.key === 'b12' ? 'B12' : c.key === 'vitd' ? 'Vit D' : c.key.charAt(0).toUpperCase() + c.key.slice(1)}</td>
                        {Array.from({ length: 7 }).map((_, i) => {
                          const d = format(subDays(new Date(), 6 - i), 'yyyy-MM-dd')
                          const log = allLogs.find(l => l.log_date === d)
                          const val = log ? !!log[c.key as keyof DailyLog] : null
                          return (
                            <td key={i} className="text-center py-1">
                              <span className={`inline-block w-6 h-6 rounded-full text-center leading-6 ${
                                val === true ? 'bg-green-100 text-green-600' :
                                val === false ? 'bg-red-50 text-red-300' :
                                'bg-gray-50 text-gray-200'
                              }`}>
                                {val === true ? '✓' : val === false ? '✗' : '·'}
                              </span>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* PLAN TAB */}
        {!loading && tab === 'plan' && (
          <div className="fade-in space-y-4">
            <div className="bg-gradient-to-r from-purple-500 to-blue-600 rounded-2xl p-4 text-white">
              <p className="font-bold text-lg">Your 60-day plan</p>
              <p className="text-purple-100 text-sm mt-0.5">Prescribed by Dr. Ashishkumar Mishra</p>
              <p className="text-purple-200 text-xs mt-1">Started: 7 Apr 2026 → Ends: 5 Jun 2026</p>
            </div>

            {[
              { emoji: '💊', title: 'A to Z NS Plus', detail: '1 tablet · Daily · After food at 12pm', note: 'Multivitamin — covers all gaps during fasting', badge: 'Daily', color: 'green' },
              { emoji: '⚡', title: 'Nurokind-Next capsule', detail: '1 capsule · Daily · After food at 12pm', note: 'Mecobalamin 1500mcg — fixes your B12 deficiency', badge: 'Daily', color: 'yellow' },
              { emoji: '☀️', title: 'Uprise D3 60K', detail: '1 capsule · Every Monday · After food with milk', note: 'Cholecalciferol 60,000 IU — fixes Vitamin D deficiency (10 weeks)', badge: 'Weekly Mon', color: 'orange' },
            ].map(m => (
              <div key={m.title} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
                <div className="flex items-start gap-3">
                  <span className="text-3xl">{m.emoji}</span>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">{m.title}</div>
                    <div className="text-xs text-gray-500 mt-0.5">{m.detail}</div>
                    <div className="text-xs text-gray-400 mt-1 italic">{m.note}</div>
                    <span className={`inline-block mt-2 text-xs px-2.5 py-0.5 rounded-full font-medium ${
                      m.color === 'green' ? 'bg-green-100 text-green-700' :
                      m.color === 'yellow' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-orange-100 text-orange-700'
                    }`}>{m.badge}</span>
                  </div>
                </div>
              </div>
            ))}

            <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <p className="font-semibold text-gray-800 mb-3">🏃 Daily routine</p>
              {[
                { time: '4–6am', act: 'Wake up', tip: 'Consistent wake time is key' },
                { time: '6–8am', act: 'Walk / light exercise', tip: '20–30 mins, even a walk counts' },
                { time: '8am–12pm', act: 'Fasting window', tip: 'Water, black tea, black coffee only' },
                { time: '12pm', act: 'First meal + medicines', tip: 'A to Z NS Plus + Nurokind-Next' },
                { time: '12–8pm', act: 'Eating window', tip: 'Avoid oily & fatty food' },
                { time: '8pm', act: 'Stop eating', tip: 'Start 16-hr fast again' },
                { time: '11pm', act: 'Sleep', tip: 'Consistent bedtime is important' },
              ].map(r => (
                <div key={r.time} className="flex gap-3 mb-3 last:mb-0">
                  <div className="text-xs text-purple-600 font-bold w-16 pt-0.5 flex-shrink-0">{r.time}</div>
                  <div>
                    <div className="text-sm font-medium text-gray-800">{r.act}</div>
                    <div className="text-xs text-gray-400">{r.tip}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
              <p className="text-sm font-semibold text-amber-800 mb-1">⚠️ Important reminders</p>
              <ul className="text-xs text-amber-700 space-y-1 list-disc list-inside">
                <li>Vit D is ONLY on Mondays — 10 weeks total</li>
                <li>Take Vit D with milk (fat needed for absorption)</li>
                <li>Retest B12 and Vit D after 2 months</li>
                <li>Follow up with doctor at end of 2 months</li>
              </ul>
            </div>
          </div>
        )}

        <div className="mt-8 text-center text-xs text-gray-300">
          Built for Umesh's 60-day transformation 💪
        </div>
      </div>
    </div>
  )
}
