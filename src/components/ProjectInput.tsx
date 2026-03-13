/**
 * @file ProjectInput.tsx — Landing page hero with problem input form.
 *
 * The main entry point UI where users describe their business problem.
 * Features a large textarea, example problem cards, enterprise context
 * status indicator, and a list of recent projects.
 */

'use client'

import { useState } from 'react'
import { ArrowRight, Sparkles, Clock, Zap } from 'lucide-react'
import { useStore } from '@/store/useStore'

// Example problems shown as clickable cards below the input
const EXAMPLE_PROBLEMS = [
  {
    title: 'Inventory Visibility',
    desc: 'We don\'t know when we\'re about to run out of critical inventory. We need better visibility into stock levels across warehouses.',
  },
  {
    title: 'Customer Onboarding',
    desc: 'Our customer onboarding takes 3 weeks and involves 12 manual steps. We need to automate this workflow.',
  },
  {
    title: 'Sales Dashboard',
    desc: 'Sales team needs a real-time dashboard showing pipeline, conversion rates, and revenue forecasts pulled from Salesforce.',
  },
  {
    title: 'Compliance Tracker',
    desc: 'We need to track compliance training completion across 500+ employees with automated reminders and reporting.',
  },
]

/**
 * ProjectInput — hero section with textarea for problem description,
 * example cards, enterprise context badge, and recent project list.
 */
export default function ProjectInput({ onSubmit }: { onSubmit: (problem: string) => void }) {
  const [problem, setProblem] = useState('')
  const { projects, enterpriseContext } = useStore()

  // --- Render ---
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-8">
      <div className="w-full max-w-3xl">
        {/* Hero heading */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-indigo-500/10 text-indigo-400 text-xs px-3 py-1.5 rounded-full mb-6 border border-indigo-500/20">
            <Sparkles size={12} />
            Enterprise AI Software Builder
          </div>
          <h1 className="text-4xl font-bold mb-3">
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-indigo-300 bg-clip-text text-transparent">
              What problem do you need solving?
            </span>
          </h1>
          <p className="text-zinc-500 text-lg">
            Describe your business challenge. CloneAI will design and build a solution.
          </p>
        </div>

        {/* Problem input textarea with submit button */}
        <div className="relative mb-8">
          <textarea
            value={problem}
            onChange={(e) => setProblem(e.target.value)}
            placeholder="e.g., We need a tool that tracks inventory levels across 3 warehouses and alerts the team before stockouts..."
            rows={4}
            className="w-full bg-zinc-900/50 border border-zinc-700/50 rounded-2xl px-6 py-4 text-base text-zinc-200 outline-none resize-none focus:border-indigo-500/50 focus:ring-2 focus:ring-indigo-500/10 placeholder:text-zinc-600"
          />
          <button
            onClick={() => problem.trim() && onSubmit(problem.trim())}
            disabled={!problem.trim()}
            className="absolute bottom-4 right-4 flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:from-zinc-700 disabled:to-zinc-700 disabled:text-zinc-500 text-white px-5 py-2.5 rounded-xl text-sm font-medium transition-all"
          >
            Build It
            <ArrowRight size={16} />
          </button>
        </div>

        {/* Example problem cards — click to populate the textarea */}
        <div className="mb-10">
          <p className="text-xs text-zinc-600 uppercase tracking-wider mb-3">Example problems</p>
          <div className="grid grid-cols-2 gap-3">
            {EXAMPLE_PROBLEMS.map((ex) => (
              <button
                key={ex.title}
                onClick={() => setProblem(ex.desc)}
                className="text-left p-4 rounded-xl bg-zinc-800/30 border border-zinc-700/30 hover:border-indigo-500/30 hover:bg-indigo-500/5 transition-all"
              >
                <div className="text-sm font-medium text-zinc-300 mb-1">{ex.title}</div>
                <div className="text-xs text-zinc-500 line-clamp-2">{ex.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Enterprise context status — shown when configured */}
        {enterpriseContext.configured && (
          <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
            <Zap size={12} className="text-indigo-400" />
            Building with context from <span className="text-indigo-400">{enterpriseContext.organization.name || 'your organization'}</span>
            — {enterpriseContext.organization.techStack.length} technologies, {enterpriseContext.dataSources.connected.length} data sources
          </div>
        )}

        {/* Recent projects list */}
        {projects.length > 0 && (
          <div className="mt-10">
            <p className="text-xs text-zinc-600 uppercase tracking-wider mb-3">Recent Projects</p>
            <div className="space-y-2">
              {projects.slice(-5).reverse().map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-3 p-3 rounded-lg bg-zinc-800/30 border border-zinc-700/30"
                >
                  {/* Status dot: green=complete, pulse-indigo=building, yellow=proposal */}
                  <div className={`w-2 h-2 rounded-full ${
                    p.status === 'complete' ? 'bg-green-500' : p.status === 'building' ? 'bg-indigo-500 animate-pulse' : 'bg-yellow-500'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-zinc-300 truncate">{p.name}</div>
                    <div className="text-[11px] text-zinc-600">{p.description.slice(0, 80)}...</div>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-zinc-600">
                    <Clock size={10} />
                    {new Date(p.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
