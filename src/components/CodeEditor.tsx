/**
 * @file CodeEditor.tsx — Monaco-based code editor for the workspace.
 *
 * Displays the currently selected file in a VS Code-style editor with
 * syntax highlighting, bracket colorization, and dark theme. Changes
 * are written back to the Zustand store in real time.
 * Monaco is loaded dynamically (no SSR) to avoid server-side issues.
 */

'use client'

import dynamic from 'next/dynamic'
import { useStore } from '@/store/useStore'

// Lazy-load Monaco to avoid SSR hydration issues
const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false })

/** Maps file extensions to Monaco language identifiers. */
function getLanguage(path: string): string {
  if (path.endsWith('.html')) return 'html'
  if (path.endsWith('.css')) return 'css'
  if (path.endsWith('.js')) return 'javascript'
  if (path.endsWith('.ts') || path.endsWith('.tsx')) return 'typescript'
  if (path.endsWith('.json')) return 'json'
  if (path.endsWith('.md')) return 'markdown'
  if (path.endsWith('.py')) return 'python'
  return 'plaintext'
}

/**
 * CodeEditor — renders the Monaco editor for the active file, or an
 * empty-state message when no file is selected.
 */
export default function CodeEditor() {
  const { activeFile, getFileContent, updateFileContent } = useStore()

  // --- Empty State ---
  if (!activeFile) {
    return (
      <div className="flex-1 flex items-center justify-center bg-[#0e0e10] text-zinc-600">
        <div className="text-center">
          <p className="text-lg">No file selected</p>
          <p className="text-sm mt-1">Select a file from the sidebar or chat with AI to generate code</p>
        </div>
      </div>
    )
  }

  const content = getFileContent(activeFile) || ''

  // --- Render ---
  return (
    <div className="flex-1 flex flex-col bg-[#0e0e10]">
      {/* File path tab */}
      <div className="flex items-center px-4 py-1.5 border-b border-zinc-800 bg-[#111113]">
        <span className="text-xs text-zinc-400 font-mono">{activeFile}</span>
      </div>
      {/* Monaco editor instance */}
      <div className="flex-1">
        <MonacoEditor
          height="100%"
          language={getLanguage(activeFile)}
          value={content}
          theme="vs-dark"
          onChange={(val) => { if (val !== undefined) updateFileContent(activeFile, val) }}
          options={{
            minimap: { enabled: false },
            fontSize: 13,
            fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
            lineNumbers: 'on',
            scrollBeyondLastLine: false,
            padding: { top: 12 },
            renderLineHighlight: 'gutter',
            bracketPairColorization: { enabled: true },
            smoothScrolling: true,
            cursorBlinking: 'smooth',
            cursorSmoothCaretAnimation: 'on',
          }}
        />
      </div>
    </div>
  )
}
