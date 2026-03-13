/**
 * @file PreferenceMemory.tsx — Preference memory modal (Pillar 4: Adaptability).
 *
 * Full-screen overlay that displays learned user preferences (code style,
 * tech stack, UI preferences, architecture patterns). Supports:
 *   - Filtering by session (current vs all-time) and category
 *   - Toggling individual preferences on/off
 *   - Detecting conflicting preferences (same key, different values)
 *   - Export/import as JSON for portability
 */

'use client'

import { useState } from 'react'
import { X, Download, Upload, Tag, ToggleLeft, ToggleRight, AlertTriangle } from 'lucide-react'
import { useStore } from '@/store/useStore'

// Available preference categories for filtering
const categories = ['Code Style', 'Tech Stack', 'UI Preferences', 'Architecture Patterns'] as const

export default function PreferenceMemory() {
  // --- State Management ---
  const { preferences, togglePreference, removePreference, addPreference, setShowPreferenceMemory } = useStore()
  const [activeTab, setActiveTab] = useState<'session' | 'all'>('session')
  const [activeCategory, setActiveCategory] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [importText, setImportText] = useState('')

  // Filter preferences by active tab (session scope) and category
  const sessionId = 'current'
  const filtered = preferences.filter(p => {
    if (activeTab === 'session' && p.session !== sessionId) return false
    if (activeCategory && p.category !== activeCategory) return false
    return true
  })

  // --- Event Handlers ---

  /** Exports all preferences as a downloadable JSON file. */
  const handleExport = () => {
    const data = JSON.stringify(preferences, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'preferences.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  /** Parses pasted JSON and imports each preference into the store. */
  const handleImport = () => {
    try {
      const data = JSON.parse(importText)
      if (Array.isArray(data)) {
        data.forEach((p: { id: string; category: string; key: string; value: string; source: 'explicit' | 'inferred'; session: string }) => {
          addPreference({ ...p, enabled: true })
        })
      }
      setImporting(false)
      setImportText('')
    } catch {
      // invalid JSON — silently ignore
    }
  }

  // Detect conflicts: same key with different values across preferences
  const conflicts = preferences.reduce<{ a: typeof preferences[0]; b: typeof preferences[0] }[]>((acc, p, i) => {
    for (let j = i + 1; j < preferences.length; j++) {
      if (preferences[j].key === p.key && preferences[j].value !== p.value) {
        acc.push({ a: p, b: preferences[j] })
      }
    }
    return acc
  }, [])

  // --- Render ---
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-[#141416] border border-zinc-800 rounded-2xl w-full max-w-xl max-h-[70vh] overflow-hidden shadow-2xl flex flex-col">
        {/* Header with export/import actions */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <Tag size={16} className="text-purple-400" />
            <h2 className="text-lg font-semibold text-zinc-200">Preference Memory</h2>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleExport} className="text-xs text-zinc-600 hover:text-zinc-400 flex items-center gap-1">
              <Download size={12} /> Export
            </button>
            <button onClick={() => setImporting(!importing)} className="text-xs text-zinc-600 hover:text-zinc-400 flex items-center gap-1">
              <Upload size={12} /> Import
            </button>
            <button onClick={() => setShowPreferenceMemory(false)} className="text-zinc-600 hover:text-zinc-400">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Import textarea — shown when importing */}
        {importing && (
          <div className="px-6 py-3 border-b border-zinc-800 bg-zinc-900/50">
            <textarea value={importText} onChange={(e) => setImportText(e.target.value)}
              placeholder="Paste JSON preferences here..."
              className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-300 h-20 resize-none outline-none" />
            <button onClick={handleImport} className="text-xs text-indigo-400 hover:text-indigo-300 mt-1">Import →</button>
          </div>
        )}

        {/* Filter tabs: session scope + category chips */}
        <div className="flex items-center gap-1 px-6 py-2 border-b border-zinc-800">
          <button onClick={() => setActiveTab('session')}
            className={`text-xs px-3 py-1 rounded-md ${activeTab === 'session' ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-600'}`}>
            This Session
          </button>
          <button onClick={() => setActiveTab('all')}
            className={`text-xs px-3 py-1 rounded-md ${activeTab === 'all' ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-600'}`}>
            All Time
          </button>
          <div className="flex-1" />
          {categories.map(cat => (
            <button key={cat} onClick={() => setActiveCategory(activeCategory === cat ? null : cat)}
              className={`text-[10px] px-2 py-0.5 rounded-full border ${
                activeCategory === cat ? 'border-purple-500/50 text-purple-400 bg-purple-500/10' : 'border-zinc-800 text-zinc-600'
              }`}>
              {cat}
            </button>
          ))}
        </div>

        {/* Conflict warnings — shown when same key has different values */}
        {conflicts.length > 0 && (
          <div className="px-6 py-2 bg-yellow-500/5 border-b border-yellow-500/10">
            <div className="flex items-center gap-1 text-xs text-yellow-400 mb-1">
              <AlertTriangle size={12} /> Conflicts detected
            </div>
            {conflicts.map((c, i) => (
              <div key={i} className="text-[10px] text-yellow-200/60">
                <span className="text-yellow-400">{c.a.key}</span>: &quot;{c.a.value}&quot; vs &quot;{c.b.value}&quot;
              </div>
            ))}
          </div>
        )}

        {/* Preference list */}
        <div className="flex-1 overflow-y-auto px-6 py-3">
          {filtered.length === 0 ? (
            <div className="text-center py-8 text-zinc-600 text-sm">
              No preferences captured yet. They&apos;ll appear as the AI learns your style.
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((pref) => (
                <div key={pref.id} className="flex items-center gap-3 bg-zinc-900/50 border border-zinc-800 rounded-lg px-3 py-2 group">
                  {/* Toggle switch */}
                  <button onClick={() => togglePreference(pref.id)} className="shrink-0">
                    {pref.enabled
                      ? <ToggleRight size={18} className="text-indigo-400" />
                      : <ToggleLeft size={18} className="text-zinc-700" />
                    }
                  </button>
                  {/* Key + value + source badge */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm ${pref.enabled ? 'text-zinc-200' : 'text-zinc-600'}`}>{pref.key}</span>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        pref.source === 'explicit' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-zinc-800 text-zinc-500'
                      }`}>
                        {pref.source}
                      </span>
                    </div>
                    <span className="text-xs text-zinc-500">{pref.value}</span>
                  </div>
                  <span className="text-[10px] text-zinc-700 shrink-0">{pref.category}</span>
                  {/* Delete button — visible on hover */}
                  <button onClick={() => removePreference(pref.id)}
                    className="opacity-0 group-hover:opacity-100 text-zinc-700 hover:text-red-400 transition-all shrink-0">
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
