/**
 * @file useStore.ts — Global Zustand store for CloneAI.
 *
 * Central state management for the entire application. Organized into
 * logical sections:
 *   - View state (app view, sidebar, panels)
 *   - Enterprise context (org info, infra, compliance, design standards)
 *   - Projects & technical proposals
 *   - Agent orchestration (5 AI agents with status/progress)
 *   - File system (virtual file tree with CRUD)
 *   - Chat (messages, streaming, generation state)
 *   - Preview (HTML iframe content)
 *   - Design document
 *   - Interaction Quality System (4 pillars: alignment, steerability,
 *     verification, adaptability)
 *   - Task session system (tracks build progress)
 *
 * All state mutations are defined as actions on the store.
 */

import { create } from 'zustand'

// --- Type Definitions ---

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
  files?: FileChange[]
}

export interface FileChange {
  path: string
  content: string
  status: 'created' | 'modified'
}

export type TaskStatus = 'pending' | 'in-progress' | 'done' | 'error'

export interface Task {
  id: string
  label: string
  status: TaskStatus
  startedAt?: number
  completedAt?: number
  error?: string
}

export interface ArchitectureDecision {
  id: string
  text: string
  timestamp: number
}

export interface DesignDocData {
  requirements: string[]
  architecture: string
  plan: { step: number; task: string; depends: number[] }[]
  files: { path: string; reason: string }[]
  tradeoffs: string[]
}

export interface TaskSession {
  id: string
  prompt: string
  tasks: Task[]
  fileChanges: FileChange[]
  decisions: ArchitectureDecision[]
  errors: string[]
  startedAt: number
  completedAt?: number
}

// --- Enterprise Context Types ---

export interface EnterpriseContext {
  configured: boolean
  organization: {
    name: string
    industry: string
    teamSize: string
    techStack: string[]
  }
  infrastructure: {
    databases: string[]
    apis: string[]
    authProviders: string[]
    cicd: string[]
    cloud: string[]
  }
  compliance: {
    frameworks: string[]
    dataResidency: string
    authRequirements: string[]
  }
  designStandards: {
    uiFramework: string
    colorScheme: string
    componentLibrary: string
    codingStandards: string[]
  }
  dataSources: {
    connected: string[]
  }
}

// --- Agent Types ---

export type AgentRole = 'ux' | 'frontend' | 'backend' | 'security' | 'integration'
export type AgentStatus = 'idle' | 'working' | 'done' | 'error'

export interface AgentState {
  role: AgentRole
  label: string
  emoji: string
  status: AgentStatus
  currentTask: string
  output: string[]
  progress: number
}

// --- Proposal & Project Types ---

export interface TechnicalProposal {
  requirements: string[]
  architecture: string
  technologyChoices: { tech: string; reason: string }[]
  integrationPoints: { system: string; purpose: string }[]
  complianceChecklist: { item: string; met: boolean }[]
  complexity: 'Low' | 'Medium' | 'High' | 'Very High'
  timeline: string
  approved: boolean | null
}

export interface Project {
  id: string
  name: string
  description: string
  createdAt: number
  status: 'proposal' | 'building' | 'complete'
}

export type AppView = 'landing' | 'context-wizard' | 'workspace'

// --- App Session Types (multi-session support) ---

export interface AppSession {
  id: string
  name: string
  createdAt: number
  status: 'active' | 'complete' | 'archived'
  messages: ChatMessage[]
}

// --- Interaction Quality System Types (4 Pillars) ---

export interface InteractionScores {
  alignment: number      // Pillar 1: How well AI understood the intent
  steerability: number   // Pillar 2: User control over decisions
  verification: number   // Pillar 3: Output artifact approval rate
  adaptability: number   // Pillar 4: Learned preference usage
}

export interface IntentResolution {
  requirements: string[]
  ambiguities: string[]
  clarifications: { q: string; a: string }[]
  confirmed: boolean
}

export interface ControlPoint {
  id: string
  label: string
  options: { label: string; description: string }[]
  selected: string | null
  urgency: 'blocking' | 'important' | 'minor'
  decidedBy: 'user' | 'agent'
}

export interface VerificationArtifact {
  type: 'preview' | 'api-test' | 'data' | 'diff' | 'custom'
  content: string
  status: 'pending' | 'approved' | 'rejected'
}

export interface Preference {
  id: string
  category: string
  key: string
  value: string
  source: 'explicit' | 'inferred'
  session: string
  enabled: boolean
}

// --- Store Interface ---

interface AppState {
  // View state
  appView: AppView
  setAppView: (view: AppView) => void

  // Enterprise context
  enterpriseContext: EnterpriseContext
  setEnterpriseContext: (ctx: EnterpriseContext) => void
  updateEnterpriseContext: (partial: Partial<EnterpriseContext>) => void

  // Projects
  projects: Project[]
  activeProject: Project | null
  addProject: (project: Project) => void
  setActiveProject: (project: Project | null) => void

  // Technical proposal
  technicalProposal: TechnicalProposal | null
  setTechnicalProposal: (proposal: TechnicalProposal | null) => void

  // Agent orchestration
  agents: AgentState[]
  setAgents: (agents: AgentState[]) => void
  updateAgent: (role: AgentRole, update: Partial<AgentState>) => void
  resetAgents: () => void

  // Workspace tab
  workspaceTab: 'code' | 'proposal' | 'agents'
  setWorkspaceTab: (tab: 'code' | 'proposal' | 'agents') => void

  // Files
  files: FileNode[]
  activeFile: string | null
  setFiles: (files: FileNode[]) => void
  setActiveFile: (path: string | null) => void
  updateFileContent: (path: string, content: string) => void
  addFile: (parentPath: string, name: string, type: 'file' | 'folder') => void
  deleteFile: (path: string) => void
  getFileContent: (path: string) => string | undefined

  // Chat
  chatMessages: ChatMessage[]
  addChatMessage: (msg: ChatMessage) => void
  isGenerating: boolean
  setIsGenerating: (v: boolean) => void
  streamingContent: string
  setStreamingContent: (content: string) => void
  appendStreamingContent: (content: string) => void

  // Preview
  previewHtml: string
  setPreviewHtml: (html: string) => void
  previewOpen: boolean
  togglePreview: () => void

  // Sidebar & panels
  sidebarOpen: boolean
  toggleSidebar: () => void
  dashboardOpen: boolean
  toggleDashboard: () => void

  // Design doc
  designDoc: DesignDocData | null
  designDocOpen: boolean
  setDesignDoc: (doc: DesignDocData | null) => void
  toggleDesignDoc: () => void

  // Interaction Quality System
  interactionScores: InteractionScores
  setInteractionScores: (scores: Partial<InteractionScores>) => void
  intentResolution: IntentResolution
  setIntentResolution: (ir: Partial<IntentResolution>) => void
  confirmIntent: () => void
  controlPoints: ControlPoint[]
  addControlPoint: (cp: ControlPoint) => void
  resolveControlPoint: (id: string, selected: string, decidedBy: 'user' | 'agent') => void
  verificationArtifacts: VerificationArtifact[]
  addVerificationArtifact: (va: VerificationArtifact) => void
  updateVerificationStatus: (index: number, status: 'approved' | 'rejected') => void
  preferences: Preference[]
  addPreference: (pref: Preference) => void
  togglePreference: (id: string) => void
  removePreference: (id: string) => void
  showIntentResolver: boolean
  setShowIntentResolver: (v: boolean) => void
  showControlPoints: boolean
  setShowControlPoints: (v: boolean) => void
  showVerificationPanel: boolean
  setShowVerificationPanel: (v: boolean) => void
  showPreferenceMemory: boolean
  setShowPreferenceMemory: (v: boolean) => void
  buildPhase: 'idle' | 'intent' | 'building' | 'verification' | 'complete'
  setBuildPhase: (phase: 'idle' | 'intent' | 'building' | 'verification' | 'complete') => void

  // App sessions (multi-session support)
  appSessions: AppSession[]
  currentAppSessionId: string | null
  sessionSidebarOpen: boolean
  createAppSession: (name: string) => void
  switchAppSession: (id: string) => void
  deleteAppSession: (id: string) => void
  toggleSessionSidebar: () => void

  // Task system
  currentSession: TaskSession | null
  sessionHistory: TaskSession[]
  startSession: (prompt: string) => void
  setTasks: (tasks: Task[]) => void
  updateTask: (id: string, update: Partial<Task>) => void
  addFileChange: (change: FileChange) => void
  addDecision: (text: string) => void
  addSessionError: (error: string) => void
  completeSession: () => void
}

// --- Default Values ---

const defaultEnterpriseContext: EnterpriseContext = {
  configured: false,
  organization: { name: '', industry: '', teamSize: '', techStack: [] },
  infrastructure: { databases: [], apis: [], authProviders: [], cicd: [], cloud: [] },
  compliance: { frameworks: [], dataResidency: '', authRequirements: [] },
  designStandards: { uiFramework: '', colorScheme: '', componentLibrary: '', codingStandards: [] },
  dataSources: { connected: [] },
}

const defaultAgents: AgentState[] = [
  { role: 'ux', label: 'UX Agent', emoji: '🎨', status: 'idle', currentTask: '', output: [], progress: 0 },
  { role: 'frontend', label: 'Frontend Agent', emoji: '⚛️', status: 'idle', currentTask: '', output: [], progress: 0 },
  { role: 'backend', label: 'Backend Agent', emoji: '⚙️', status: 'idle', currentTask: '', output: [], progress: 0 },
  { role: 'security', label: 'Security Agent', emoji: '🔒', status: 'idle', currentTask: '', output: [], progress: 0 },
  { role: 'integration', label: 'Integration Agent', emoji: '🔌', status: 'idle', currentTask: '', output: [], progress: 0 },
]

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
    .container { text-align: center; padding: 2rem; }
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
    <h1>Welcome to CloneAI</h1>
    <p>Enterprise software built through conversation</p>
  </div>
</body>
</html>`,
  },
  { name: 'style.css', path: '/style.css', type: 'file', content: '/* Add your styles here */\n' },
  { name: 'script.js', path: '/script.js', type: 'file', content: '// Add your JavaScript here\nconsole.log("CloneAI is running!");\n' },
]

// --- File Tree Helpers ---

/** Recursively updates file content at a given path in the tree. */
function findAndUpdate(files: FileNode[], path: string, content: string): FileNode[] {
  return files.map((f) => {
    if (f.path === path) return { ...f, content }
    if (f.children) return { ...f, children: findAndUpdate(f.children, path, content) }
    return f
  })
}

/** Recursively searches the file tree for content at a given path. */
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

/** Adds a new file/folder node to the tree under the specified parent path. */
function addToTree(files: FileNode[], parentPath: string, name: string, type: 'file' | 'folder'): FileNode[] {
  // Root-level addition
  if (parentPath === '/') {
    return [...files, { name, path: `/${name}`, type, content: type === 'file' ? '' : undefined, children: type === 'folder' ? [] : undefined }]
  }
  // Nested addition — find the parent folder and append
  return files.map((f) => {
    if (f.path === parentPath && f.type === 'folder') {
      const newChild: FileNode = { name, path: `${parentPath}/${name}`, type, content: type === 'file' ? '' : undefined, children: type === 'folder' ? [] : undefined }
      return { ...f, children: [...(f.children || []), newChild] }
    }
    if (f.children) return { ...f, children: addToTree(f.children, parentPath, name, type) }
    return f
  })
}

/** Removes a node from the tree by path (recursive). */
function removeFromTree(files: FileNode[], path: string): FileNode[] {
  return files.filter((f) => f.path !== path).map((f) => {
    if (f.children) return { ...f, children: removeFromTree(f.children, path) }
    return f
  })
}

// Session counter for generating unique session IDs
let sessionCounter = 0

// --- Store Creation ---

export const useStore = create<AppState>((set, get) => ({
  // --- View State ---
  appView: 'landing',
  setAppView: (view) => set({ appView: view }),

  // --- Enterprise Context ---
  enterpriseContext: defaultEnterpriseContext,
  setEnterpriseContext: (ctx) => set({ enterpriseContext: ctx }),
  updateEnterpriseContext: (partial) => set((s) => ({
    enterpriseContext: { ...s.enterpriseContext, ...partial },
  })),

  // --- Projects ---
  projects: [],
  activeProject: null,
  addProject: (project) => set((s) => ({ projects: [...s.projects, project] })),
  setActiveProject: (project) => set({ activeProject: project }),

  // --- Technical Proposal ---
  technicalProposal: null,
  setTechnicalProposal: (proposal) => set({ technicalProposal: proposal }),

  // --- Agent Orchestration ---
  agents: defaultAgents,
  setAgents: (agents) => set({ agents }),
  updateAgent: (role, update) => set((s) => ({
    agents: s.agents.map((a) => a.role === role ? { ...a, ...update } : a),
  })),
  resetAgents: () => set({ agents: defaultAgents.map(a => ({ ...a })) }),

  // --- Workspace Tab ---
  workspaceTab: 'code',
  setWorkspaceTab: (tab) => set({ workspaceTab: tab }),

  // --- File System ---
  files: defaultFiles,
  activeFile: '/index.html',
  setFiles: (files) => set({ files }),
  setActiveFile: (path) => set({ activeFile: path }),
  updateFileContent: (path, content) => set((s) => {
    const files = findAndUpdate(s.files, path, content)
    // Auto-update preview when index.html changes
    const htmlFile = findContent(files, '/index.html')
    return { files, previewHtml: htmlFile || s.previewHtml }
  }),
  addFile: (parentPath, name, type) => set((s) => ({ files: addToTree(s.files, parentPath, name, type) })),
  deleteFile: (path) => set((s) => ({ files: removeFromTree(s.files, path), activeFile: s.activeFile === path ? null : s.activeFile })),
  getFileContent: (path) => findContent(get().files, path),

  // --- Chat ---
  chatMessages: [],
  addChatMessage: (msg) => set((s) => ({ chatMessages: [...s.chatMessages, msg] })),
  isGenerating: false,
  setIsGenerating: (v) => set({ isGenerating: v }),
  streamingContent: '',
  setStreamingContent: (content) => set({ streamingContent: content }),
  appendStreamingContent: (content) => set((s) => ({ streamingContent: s.streamingContent + content })),

  // --- Preview ---
  previewHtml: defaultFiles[0].content || '',
  setPreviewHtml: (html) => set({ previewHtml: html }),
  previewOpen: true,
  togglePreview: () => set((s) => ({ previewOpen: !s.previewOpen })),

  // --- Sidebar & Panels ---
  sidebarOpen: true,
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  dashboardOpen: false,
  toggleDashboard: () => set((s) => ({ dashboardOpen: !s.dashboardOpen })),

  // --- Design Document ---
  designDoc: null,
  designDocOpen: false,
  setDesignDoc: (doc) => set({ designDoc: doc }),
  toggleDesignDoc: () => set((s) => ({ designDocOpen: !s.designDocOpen })),

  // --- Interaction Quality System ---
  interactionScores: { alignment: 0, steerability: 0, verification: 0, adaptability: 0 },
  setInteractionScores: (scores) => set((s) => ({ interactionScores: { ...s.interactionScores, ...scores } })),

  // Pillar 1: Intent Resolution
  intentResolution: { requirements: [], ambiguities: [], clarifications: [], confirmed: false },
  setIntentResolution: (ir) => set((s) => ({ intentResolution: { ...s.intentResolution, ...ir } })),
  confirmIntent: () => set((s) => ({ intentResolution: { ...s.intentResolution, confirmed: true } })),

  // Pillar 2: Control Points (Steerability)
  controlPoints: [],
  addControlPoint: (cp) => set((s) => ({ controlPoints: [...s.controlPoints, cp] })),
  resolveControlPoint: (id, selected, decidedBy) => set((s) => ({
    controlPoints: s.controlPoints.map((cp) => cp.id === id ? { ...cp, selected, decidedBy } : cp),
  })),

  // Pillar 3: Verification Artifacts
  verificationArtifacts: [],
  addVerificationArtifact: (va) => set((s) => ({ verificationArtifacts: [...s.verificationArtifacts, va] })),
  updateVerificationStatus: (index, status) => set((s) => ({
    verificationArtifacts: s.verificationArtifacts.map((va, i) => i === index ? { ...va, status } : va),
  })),

  // Pillar 4: Preference Memory (Adaptability)
  preferences: [],
  addPreference: (pref) => set((s) => ({ preferences: [...s.preferences, pref] })),
  togglePreference: (id) => set((s) => ({
    preferences: s.preferences.map((p) => p.id === id ? { ...p, enabled: !p.enabled } : p),
  })),
  removePreference: (id) => set((s) => ({ preferences: s.preferences.filter((p) => p.id !== id) })),

  // Panel visibility toggles
  showIntentResolver: false,
  setShowIntentResolver: (v) => set({ showIntentResolver: v }),
  showControlPoints: false,
  setShowControlPoints: (v) => set({ showControlPoints: v }),
  showVerificationPanel: false,
  setShowVerificationPanel: (v) => set({ showVerificationPanel: v }),
  showPreferenceMemory: false,
  setShowPreferenceMemory: (v) => set({ showPreferenceMemory: v }),

  // Build phase state machine: idle → intent → building → verification → complete
  buildPhase: 'idle',
  setBuildPhase: (phase) => set({ buildPhase: phase }),

  // --- App Sessions (multi-session support) ---
  appSessions: [],
  currentAppSessionId: null,
  sessionSidebarOpen: false,
  toggleSessionSidebar: () => set((s) => ({ sessionSidebarOpen: !s.sessionSidebarOpen })),

  /** Creates a new app session and sets it as active. */
  createAppSession: (name) => {
    const id = `app-session-${Date.now()}`
    const session: AppSession = { id, name, createdAt: Date.now(), status: 'active', messages: [] }
    set((s) => ({
      appSessions: [...s.appSessions, session],
      currentAppSessionId: id,
    }))
  },

  /** Switches to a different app session by ID. */
  switchAppSession: (id) => set({ currentAppSessionId: id }),

  /** Deletes an app session (cannot delete the active one). */
  deleteAppSession: (id) => set((s) => ({
    appSessions: s.appSessions.filter((sess) => sess.id !== id),
    currentAppSessionId: s.currentAppSessionId === id ? null : s.currentAppSessionId,
  })),

  // --- Task Session System ---
  currentSession: null,
  sessionHistory: [],

  /** Creates a new build session, resetting streaming state. */
  startSession: (prompt) => {
    const id = `session-${++sessionCounter}`
    set({
      currentSession: {
        id, prompt, tasks: [], fileChanges: [], decisions: [], errors: [], startedAt: Date.now(),
      },
      streamingContent: '',
    })
  },

  /** Replaces the task list for the current session. */
  setTasks: (tasks) => set((s) => {
    if (!s.currentSession) return {}
    return { currentSession: { ...s.currentSession, tasks } }
  }),

  /** Updates a single task by ID with partial fields. */
  updateTask: (id, update) => set((s) => {
    if (!s.currentSession) return {}
    return {
      currentSession: {
        ...s.currentSession,
        tasks: s.currentSession.tasks.map((t) => t.id === id ? { ...t, ...update } : t),
      },
    }
  }),

  /** Adds or updates a file change in the current session (dedupes by path). */
  addFileChange: (change) => set((s) => {
    if (!s.currentSession) return {}
    const existing = s.currentSession.fileChanges.findIndex((f) => f.path === change.path)
    const fileChanges = [...s.currentSession.fileChanges]
    if (existing >= 0) fileChanges[existing] = change
    else fileChanges.push(change)
    return { currentSession: { ...s.currentSession, fileChanges } }
  }),

  /** Appends an architecture decision to the current session. */
  addDecision: (text) => set((s) => {
    if (!s.currentSession) return {}
    return {
      currentSession: {
        ...s.currentSession,
        decisions: [...s.currentSession.decisions, { id: `dec-${Date.now()}`, text, timestamp: Date.now() }],
      },
    }
  }),

  /** Appends an error to the current session's error log. */
  addSessionError: (error) => set((s) => {
    if (!s.currentSession) return {}
    return { currentSession: { ...s.currentSession, errors: [...s.currentSession.errors, error] } }
  }),

  /** Marks the current session as complete and archives it to history. */
  completeSession: () => set((s) => {
    if (!s.currentSession) return {}
    const completed = { ...s.currentSession, completedAt: Date.now() }
    return { currentSession: completed, sessionHistory: [...s.sessionHistory, completed] }
  }),
}))
