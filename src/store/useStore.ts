import { create } from 'zustand'

export interface FileNode {
  name: string
  path: string
  type: 'file' | 'folder'
  content?: string
  children?: FileNode[]
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

interface AppState {
  files: FileNode[]
  activeFile: string | null
  chatMessages: ChatMessage[]
  isGenerating: boolean
  previewHtml: string
  sidebarOpen: boolean
  previewOpen: boolean

  setFiles: (files: FileNode[]) => void
  setActiveFile: (path: string | null) => void
  updateFileContent: (path: string, content: string) => void
  addFile: (parentPath: string, name: string, type: 'file' | 'folder') => void
  deleteFile: (path: string) => void
  addChatMessage: (msg: ChatMessage) => void
  setIsGenerating: (v: boolean) => void
  setPreviewHtml: (html: string) => void
  toggleSidebar: () => void
  togglePreview: () => void
  getFileContent: (path: string) => string | undefined
}

const defaultFiles: FileNode[] = [
  {
    name: 'index.html',
    path: '/index.html',
    type: 'file',
    content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>My App</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: 'Inter', system-ui, sans-serif;
      background: #0e0e10;
      color: #e4e4e7;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .container {
      text-align: center;
      padding: 2rem;
    }
    h1 {
      font-size: 2.5rem;
      background: linear-gradient(135deg, #818cf8, #a78bfa);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      margin-bottom: 1rem;
    }
    p { color: #a1a1aa; font-size: 1.1rem; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Welcome to Holly Code</h1>
    <p>Start chatting with AI to build your app</p>
  </div>
</body>
</html>`,
  },
  {
    name: 'style.css',
    path: '/style.css',
    type: 'file',
    content: `/* Add your styles here */\n`,
  },
  {
    name: 'script.js',
    path: '/script.js',
    type: 'file',
    content: `// Add your JavaScript here\nconsole.log('Holly Code is running!');\n`,
  },
]

function findAndUpdate(files: FileNode[], path: string, content: string): FileNode[] {
  return files.map((f) => {
    if (f.path === path) return { ...f, content }
    if (f.children) return { ...f, children: findAndUpdate(f.children, path, content) }
    return f
  })
}

function findContent(files: FileNode[], path: string): string | undefined {
  for (const f of files) {
    if (f.path === path) return f.content
    if (f.children) {
      const c = findContent(f.children, path)
      if (c !== undefined) return c
    }
  }
  return undefined
}

function addToTree(files: FileNode[], parentPath: string, name: string, type: 'file' | 'folder'): FileNode[] {
  if (parentPath === '/') {
    return [...files, { name, path: `/${name}`, type, content: type === 'file' ? '' : undefined, children: type === 'folder' ? [] : undefined }]
  }
  return files.map((f) => {
    if (f.path === parentPath && f.type === 'folder') {
      const newChild: FileNode = { name, path: `${parentPath}/${name}`, type, content: type === 'file' ? '' : undefined, children: type === 'folder' ? [] : undefined }
      return { ...f, children: [...(f.children || []), newChild] }
    }
    if (f.children) return { ...f, children: addToTree(f.children, parentPath, name, type) }
    return f
  })
}

function removeFromTree(files: FileNode[], path: string): FileNode[] {
  return files.filter((f) => f.path !== path).map((f) => {
    if (f.children) return { ...f, children: removeFromTree(f.children, path) }
    return f
  })
}

export const useStore = create<AppState>((set, get) => ({
  files: defaultFiles,
  activeFile: '/index.html',
  chatMessages: [],
  isGenerating: false,
  previewHtml: defaultFiles[0].content || '',
  sidebarOpen: true,
  previewOpen: true,

  setFiles: (files) => set({ files }),
  setActiveFile: (path) => set({ activeFile: path }),
  updateFileContent: (path, content) => set((s) => {
    const files = findAndUpdate(s.files, path, content)
    const htmlFile = findContent(files, '/index.html')
    return { files, previewHtml: htmlFile || s.previewHtml }
  }),
  addFile: (parentPath, name, type) => set((s) => ({ files: addToTree(s.files, parentPath, name, type) })),
  deleteFile: (path) => set((s) => ({ files: removeFromTree(s.files, path), activeFile: s.activeFile === path ? null : s.activeFile })),
  addChatMessage: (msg) => set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
  setIsGenerating: (v) => set({ isGenerating: v }),
  setPreviewHtml: (html) => set({ previewHtml: html }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  togglePreview: () => set((s) => ({ previewOpen: !s.previewOpen })),
  getFileContent: (path) => findContent(get().files, path),
}))
