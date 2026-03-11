'use client'

import { useState } from 'react'
import { ChevronRight, ChevronDown, File, Folder, Plus, Trash2 } from 'lucide-react'
import { FileNode, useStore } from '@/store/useStore'

function TreeItem({ node, depth = 0 }: { node: FileNode; depth?: number }) {
  const [expanded, setExpanded] = useState(true)
  const { activeFile, setActiveFile, deleteFile } = useStore()
  const isActive = activeFile === node.path

  return (
    <div>
      <div
        className={`flex items-center gap-1 px-2 py-1 cursor-pointer text-sm hover:bg-white/5 group ${
          isActive ? 'bg-indigo-500/20 text-indigo-300' : 'text-zinc-400'
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => {
          if (node.type === 'folder') setExpanded(!expanded)
          else setActiveFile(node.path)
        }}
      >
        {node.type === 'folder' ? (
          expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
        ) : (
          <File size={14} className="text-zinc-500" />
        )}
        {node.type === 'folder' && <Folder size={14} className="text-indigo-400" />}
        <span className="flex-1 truncate">{node.name}</span>
        <button
          className="opacity-0 group-hover:opacity-100 p-0.5 hover:text-red-400"
          onClick={(e) => { e.stopPropagation(); deleteFile(node.path) }}
        >
          <Trash2 size={12} />
        </button>
      </div>
      {node.type === 'folder' && expanded && node.children?.map((child) => (
        <TreeItem key={child.path} node={child} depth={depth + 1} />
      ))}
    </div>
  )
}

export default function FileTree() {
  const { files, addFile, sidebarOpen } = useStore()
  const [showNew, setShowNew] = useState(false)
  const [newName, setNewName] = useState('')

  if (!sidebarOpen) return null

  return (
    <div className="w-56 border-r border-zinc-800 bg-[#111113] flex flex-col shrink-0">
      <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
        <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Files</span>
        <button onClick={() => setShowNew(!showNew)} className="text-zinc-500 hover:text-indigo-400">
          <Plus size={14} />
        </button>
      </div>
      {showNew && (
        <div className="px-2 py-1">
          <input
            autoFocus
            className="w-full bg-zinc-800 text-sm text-zinc-200 px-2 py-1 rounded outline-none focus:ring-1 focus:ring-indigo-500"
            placeholder="filename.ext"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newName) {
                addFile('/', newName, 'file')
                setNewName('')
                setShowNew(false)
              }
              if (e.key === 'Escape') { setShowNew(false); setNewName('') }
            }}
          />
        </div>
      )}
      <div className="flex-1 overflow-y-auto py-1">
        {files.map((f) => <TreeItem key={f.path} node={f} />)}
      </div>
    </div>
  )
}
