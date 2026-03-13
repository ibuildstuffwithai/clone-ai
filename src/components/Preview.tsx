/**
 * @file Preview.tsx — Live HTML preview panel for generated code.
 *
 * Renders the current `previewHtml` from the store inside a sandboxed
 * iframe. Supports toggling visibility (collapses to a thin icon strip),
 * and manual refresh. The iframe uses `srcdoc` for inline HTML rendering
 * with `allow-scripts` sandbox for basic interactivity.
 */

'use client'

import { useStore } from '@/store/useStore'
import { Eye, EyeOff, RefreshCw } from 'lucide-react'
import { useRef } from 'react'

export default function Preview() {
  const { previewHtml, previewOpen, togglePreview } = useStore()
  const iframeRef = useRef<HTMLIFrameElement>(null)

  // --- Collapsed State ---
  // When preview is closed, show only a narrow strip with a toggle button
  if (!previewOpen) {
    return (
      <div className="w-10 border-l border-zinc-800 bg-[#111113] flex flex-col items-center pt-2">
        <button onClick={togglePreview} className="text-zinc-500 hover:text-indigo-400 p-1" title="Show Preview">
          <Eye size={16} />
        </button>
      </div>
    )
  }

  // --- Render ---
  return (
    <div className="flex-1 flex flex-col border-l border-zinc-800 bg-[#111113] min-w-0">
      {/* Header with refresh and hide buttons */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800">
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Preview</span>
        <div className="flex items-center gap-1">
          {/* Refresh: re-injects the HTML to force iframe reload */}
          <button
            onClick={() => {
              if (iframeRef.current) {
                iframeRef.current.srcdoc = previewHtml
              }
            }}
            className="text-zinc-500 hover:text-indigo-400 p-1"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
          <button onClick={togglePreview} className="text-zinc-500 hover:text-indigo-400 p-1" title="Hide Preview">
            <EyeOff size={14} />
          </button>
        </div>
      </div>
      {/* Sandboxed iframe rendering the generated HTML */}
      <div className="flex-1 bg-white">
        <iframe
          ref={iframeRef}
          srcDoc={previewHtml}
          className="w-full h-full border-0"
          sandbox="allow-scripts allow-modals"
          title="Preview"
        />
      </div>
    </div>
  )
}
