/**
 * @file page.tsx — Main entry point / home page for CloneAI.
 *
 * Renders three possible views based on `appView` state:
 *   1. **Landing** — problem input screen with enterprise context button
 *   2. **Context Wizard** — multi-step enterprise config form
 *   3. **Workspace** — the full IDE-like layout with code editor, preview,
 *      chat, agents, proposals, and interaction-quality overlays
 *
 * Also contains helper functions for generating mock proposals and
 * simulating multi-agent build workflows.
 */

'use client'

import { useCallback } from 'react'
import { PanelLeftClose, PanelLeftOpen, Activity, FileText, Zap, Settings, Code2, Users, FileSearch, Brain, History } from 'lucide-react'
import FileTree from '@/components/FileTree'
import CodeEditor from '@/components/CodeEditor'
import Preview from '@/components/Preview'
import ChatPanel from '@/components/ChatPanel'
import Dashboard from '@/components/Dashboard'
import DesignDoc from '@/components/DesignDoc'
import ContextWizard from '@/components/ContextWizard'
import ProjectInput from '@/components/ProjectInput'
import TechnicalProposal from '@/components/TechnicalProposal'
import AgentOrchestration from '@/components/AgentOrchestration'
import InteractionScore from '@/components/InteractionScore'
import IntentResolver from '@/components/IntentResolver'
import ControlPoints from '@/components/ControlPoints'
import VerificationPanel from '@/components/VerificationPanel'
import PreferenceMemory from '@/components/PreferenceMemory'
import SessionList from '@/components/SessionList'
import { useStore, type TechnicalProposal as TProposalType, type AgentRole } from '@/store/useStore'

// --- Mock Data Generators ---

/**
 * Generates a mock TechnicalProposal based on the user's problem description
 * and their enterprise context (tech stack, integrations, compliance, etc.).
 * Used when no real AI API key is configured.
 */
function generateMockProposal(problem: string, ctx: ReturnType<typeof useStore.getState>['enterpriseContext']): TProposalType {
  // Detect org capabilities to tailor the proposal
  const hasReact = ctx.organization.techStack.includes('React') || ctx.organization.techStack.includes('Next.js')
  const hasPython = ctx.organization.techStack.includes('Python')
  const hasAWS = ctx.infrastructure.cloud.includes('AWS')
  const hasPostgres = ctx.infrastructure.databases.includes('PostgreSQL')
  const hasSalesforce = ctx.dataSources.connected.includes('Salesforce')
  const hasSnowflake = ctx.dataSources.connected.includes('Snowflake')

  // Build technology choices referencing the org's existing stack
  const techChoices = [
    { tech: hasReact ? 'React / Next.js' : 'React', reason: hasReact ? `Using React/Next.js because ${ctx.organization.name || 'your org'} has standardized on it` : 'Modern component-based UI framework' },
    { tech: hasPostgres ? 'PostgreSQL' : 'PostgreSQL', reason: hasAWS && hasPostgres ? `Using PostgreSQL on AWS RDS — matches your existing database infrastructure` : 'Reliable relational database for structured data' },
    { tech: hasPython ? 'Python / FastAPI' : 'Node.js / Express', reason: hasPython ? `Python backend because your team already uses it` : 'Lightweight API server' },
    { tech: ctx.designStandards.uiFramework || 'Tailwind CSS', reason: ctx.designStandards.uiFramework ? `Using ${ctx.designStandards.uiFramework} per your design standards` : 'Utility-first CSS for rapid UI development' },
  ]

  // Map connected data sources to integration points
  const integrations = []
  if (hasSalesforce) integrations.push({ system: 'Salesforce', purpose: 'Pull customer and pipeline data for reporting' })
  if (hasSnowflake) integrations.push({ system: 'Snowflake', purpose: 'Query historical analytics and warehouse data' })
  if (ctx.dataSources.connected.includes('Jira')) integrations.push({ system: 'Jira', purpose: 'Sync project tasks and track progress' })
  if (ctx.dataSources.connected.includes('GitHub')) integrations.push({ system: 'GitHub', purpose: 'CI/CD integration and code management' })
  if (ctx.dataSources.connected.includes('Slack')) integrations.push({ system: 'Slack', purpose: 'Send notifications and alerts to team channels' })

  // Build compliance checklist from org's frameworks
  const compliance = ctx.compliance.frameworks.map(f => ({ item: `${f} compliance`, met: true }))
  if (ctx.compliance.dataResidency) compliance.push({ item: `Data residency: ${ctx.compliance.dataResidency}`, met: true })
  ctx.compliance.authRequirements.forEach(a => compliance.push({ item: a, met: true }))
  if (compliance.length === 0) compliance.push({ item: 'Standard security best practices', met: true })

  return {
    requirements: [
      `Solve: "${problem.slice(0, 100)}${problem.length > 100 ? '...' : ''}"`,
      'Real-time data visualization with interactive dashboards',
      'Role-based access control with audit logging',
      'RESTful API with webhook support for external integrations',
      `Responsive UI matching ${ctx.organization.name || 'organization'} design standards`,
      'Automated alerting and notification system',
    ],
    architecture: `┌─────────────────────────────────────┐
│           Client Application         │
│  ${hasReact ? 'Next.js + React' : 'React SPA'}  │  ${ctx.designStandards.uiFramework || 'Tailwind CSS'}   │
├─────────────────────────────────────┤
│            API Gateway               │
│   ${ctx.infrastructure.authProviders[0] || 'JWT'} Auth  │  Rate Limiting  │
├──────────┬──────────┬───────────────┤
│ REST API │ WebSocket│  Webhooks     │
│ ${hasPython ? 'FastAPI' : 'Express'}  │  Server  │  Handlers     │
├──────────┴──────────┴───────────────┤
│         Data Layer                   │
│  ${hasPostgres ? 'PostgreSQL' : 'Database'}  │  Redis Cache  │  ${hasSnowflake ? 'Snowflake' : 'Analytics'}  │
├─────────────────────────────────────┤
│       External Integrations          │
│  ${integrations.map(i => i.system).join('  │  ') || 'None configured'}  │
└─────────────────────────────────────┘`,
    technologyChoices: techChoices,
    integrationPoints: integrations,
    complianceChecklist: compliance,
    // Complexity scales with number of integrations
    complexity: integrations.length > 2 ? 'High' : integrations.length > 0 ? 'Medium' : 'Low',
    timeline: integrations.length > 2 ? '4-6 weeks' : integrations.length > 0 ? '2-3 weeks' : '1-2 weeks',
    approved: null,
  }
}

// --- Agent Simulation ---

/**
 * Simulates the multi-agent build workflow with staggered timeouts.
 * Each agent (UX, frontend, backend, security, integration) progresses
 * through tasks and outputs, then calls `onComplete` when all are done.
 */
function simulateAgentWork(
  updateAgent: (role: AgentRole, update: Record<string, unknown>) => void,
  resetAgents: () => void,
  onComplete: () => void,
) {
  resetAgents()

  const agents: { role: AgentRole; tasks: string[]; outputs: string[] }[] = [
    { role: 'ux', tasks: ['Analyzing user requirements', 'Creating wireframes', 'Designing component hierarchy'], outputs: ['✓ User flow mapped', '✓ 8 screens designed', '✓ Component tree finalized', '✓ Design tokens exported'] },
    { role: 'frontend', tasks: ['Scaffolding React components', 'Building dashboard views', 'Implementing data tables'], outputs: ['✓ 12 components created', '✓ Dashboard layout complete', '✓ Data grid with sorting/filtering', '✓ Responsive breakpoints set'] },
    { role: 'backend', tasks: ['Defining data models', 'Building REST endpoints', 'Setting up WebSocket server'], outputs: ['✓ 6 database tables created', '✓ 14 API endpoints', '✓ Real-time subscriptions ready', '✓ Migration scripts generated'] },
    { role: 'security', tasks: ['Auditing auth flow', 'Checking compliance requirements', 'Scanning dependencies'], outputs: ['✓ Auth flow validated', '✓ RBAC policies applied', '✓ Compliance checks passed', '✓ No vulnerable dependencies'] },
    { role: 'integration', tasks: ['Configuring API connectors', 'Testing data sync', 'Setting up webhooks'], outputs: ['✓ Salesforce connector ready', '✓ Data sync verified', '✓ Webhook handlers deployed', '✓ Error handling configured'] },
  ]

  let delay = 0
  agents.forEach((agent, agentIdx) => {
    // Stagger each agent's start by 1.5s
    const startDelay = agentIdx * 1500
    delay = startDelay

    // Start working
    setTimeout(() => {
      updateAgent(agent.role, { status: 'working', currentTask: agent.tasks[0], progress: 0 })
    }, startDelay)

    // Progress through tasks sequentially
    agent.tasks.forEach((task, taskIdx) => {
      const taskDelay = startDelay + (taskIdx + 1) * 1200
      delay = Math.max(delay, taskDelay)
      setTimeout(() => {
        const progress = Math.min(((taskIdx + 1) / agent.tasks.length) * 100, 95)
        updateAgent(agent.role, { currentTask: task, progress })
      }, taskDelay)
    })

    // Stream output lines progressively
    agent.outputs.forEach((output, outIdx) => {
      const outDelay = startDelay + 1000 + outIdx * 800
      delay = Math.max(delay, outDelay)
      setTimeout(() => {
        updateAgent(agent.role, {
          output: agent.outputs.slice(0, outIdx + 1),
        })
      }, outDelay)
    })

    // Mark agent as complete
    const completeDelay = startDelay + agent.tasks.length * 1200 + 1500
    delay = Math.max(delay, completeDelay)
    setTimeout(() => {
      updateAgent(agent.role, { status: 'done', progress: 100, currentTask: 'Complete' })
    }, completeDelay)
  })

  // Fire onComplete after the last agent finishes
  setTimeout(onComplete, delay + 500)
}

// --- Main Page Component ---

/**
 * Home — the root page component. Manages top-level app view routing
 * (landing / context-wizard / workspace) and orchestrates the build flow:
 *   problem input → intent resolution → proposal → agent build → verification
 */
export default function Home() {
  // --- State Management ---
  const {
    appView, setAppView,
    sidebarOpen, toggleSidebar,
    dashboardOpen, toggleDashboard,
    designDocOpen, toggleDesignDoc,
    enterpriseContext,
    activeProject, setActiveProject, addProject,
    technicalProposal, setTechnicalProposal,
    workspaceTab, setWorkspaceTab,
    updateAgent, resetAgents,
    showIntentResolver, setShowIntentResolver,
    showVerificationPanel,
    showPreferenceMemory, setShowPreferenceMemory,
    buildPhase, setBuildPhase,
    setIntentResolution, setInteractionScores,
    addControlPoint, addVerificationArtifact, addPreference,
    controlPoints,
    createAppSession,
    sessionSidebarOpen,
    toggleSessionSidebar,
    appSessions,
  } = useStore()

  // --- Event Handlers ---

  /**
   * Handles the user submitting a problem description from the landing page.
   * Creates a project, seeds the interaction-quality system (intent, control
   * points, preferences), generates a mock proposal, and transitions to
   * the workspace view.
   */
  const handleProblemSubmit = useCallback((problem: string) => {
    // Create a new app session
    const sessionName = problem.slice(0, 60) || 'New Project'
    createAppSession(sessionName)

    // Create the project record
    const project = {
      id: `proj-${Date.now()}`,
      name: problem.slice(0, 50),
      description: problem,
      createdAt: Date.now(),
      status: 'proposal' as const,
    }
    addProject(project)
    setActiveProject(project)

    // Pillar 1: Intent Resolution — seed parsed requirements & ambiguities
    setIntentResolution({
      requirements: [
        `Build: "${problem.slice(0, 80)}${problem.length > 80 ? '...' : ''}"`,
        'Production-ready with enterprise standards',
        'Dark theme with indigo/purple design system',
        'Responsive layout with mobile support',
      ],
      ambiguities: [
        'Authentication method not specified — SSO, JWT, or OAuth?',
        'Data persistence layer unclear — SQL, NoSQL, or in-memory?',
      ],
      clarifications: [
        { q: 'Should this include user authentication and role-based access?', a: '' },
        { q: 'What is the expected data volume — small (<1K records) or large-scale?', a: '' },
        { q: 'Any specific third-party integrations needed?', a: '' },
      ],
      confirmed: false,
    })
    setInteractionScores({ alignment: 40, steerability: 0, verification: 0, adaptability: 0 })
    setBuildPhase('intent')
    setShowIntentResolver(true)

    // Pillar 2: Control Points — seed key architectural decisions for user
    addControlPoint({
      id: 'cp-db', label: 'Database Choice', urgency: 'blocking',
      options: [
        { label: 'PostgreSQL', description: 'Relational, strong consistency, great for structured data' },
        { label: 'MongoDB', description: 'Document-based, flexible schema, good for rapid iteration' },
      ],
      selected: null, decidedBy: 'user',
    })
    addControlPoint({
      id: 'cp-auth', label: 'Authentication Strategy', urgency: 'important',
      options: [
        { label: 'JWT Tokens', description: 'Stateless, scalable, good for SPAs' },
        { label: 'Session Cookies', description: 'Server-side sessions, simpler but stateful' },
      ],
      selected: null, decidedBy: 'user',
    })
    addControlPoint({
      id: 'cp-style', label: 'CSS Approach', urgency: 'minor',
      options: [
        { label: 'Tailwind CSS', description: 'Utility-first, rapid development' },
        { label: 'CSS Modules', description: 'Scoped styles, traditional approach' },
      ],
      selected: null, decidedBy: 'user',
    })

    // Pillar 4: Adaptability — seed inferred preferences from context
    addPreference({ id: 'pref-1', category: 'UI Preferences', key: 'Dark Mode', value: 'Always use dark theme #0e0e10', source: 'inferred', session: 'current', enabled: true })
    addPreference({ id: 'pref-2', category: 'Code Style', key: 'TypeScript Strict', value: 'strict mode enabled', source: 'inferred', session: 'current', enabled: true })
    addPreference({ id: 'pref-3', category: 'Tech Stack', key: 'React + Next.js', value: 'Preferred frontend framework', source: 'explicit', session: 'current', enabled: true })
    setInteractionScores({ adaptability: 45 })

    // Generate and display the proposal
    const proposal = generateMockProposal(problem, enterpriseContext)
    setTechnicalProposal(proposal)
    setWorkspaceTab('proposal')
    setAppView('workspace')
  }, [enterpriseContext, addProject, setActiveProject, setTechnicalProposal, setWorkspaceTab, setAppView,
    setIntentResolution, setInteractionScores, setBuildPhase, setShowIntentResolver, addControlPoint, addPreference, createAppSession])

  /**
   * Handles approving the technical proposal — triggers the agent simulation,
   * then transitions to the verification phase once agents complete.
   */
  const handleApprove = useCallback(() => {
    if (!technicalProposal) return
    setTechnicalProposal({ ...technicalProposal, approved: true })
    setWorkspaceTab('agents')
    setBuildPhase('building')

    simulateAgentWork(
      updateAgent as (role: AgentRole, update: Record<string, unknown>) => void,
      resetAgents,
      () => {
        setWorkspaceTab('code')
        // Pillar 3: Verification — add artifacts for user review
        addVerificationArtifact({
          type: 'preview',
          content: '<!DOCTYPE html><html><head><style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:Inter,sans-serif;background:#0e0e10;color:#e4e4e7;display:flex;align-items:center;justify-content:center;min-height:100vh}.container{text-align:center;padding:2rem}h1{font-size:2.5rem;background:linear-gradient(135deg,#818cf8,#a78bfa);-webkit-background-clip:text;-webkit-text-fill-color:transparent;margin-bottom:1rem}p{color:#a1a1aa;font-size:1.1rem}</style></head><body><div class="container"><h1>Built by CloneAI</h1><p>Enterprise application preview</p></div></body></html>',
          status: 'pending',
        })
        addVerificationArtifact({
          type: 'diff',
          content: '+ index.html (created)\n+ style.css (created)\n+ script.js (created)\n\n@@ index.html @@\n+ <!DOCTYPE html>\n+ <html lang="en">\n+   <head>...</head>\n+   <body>...</body>\n+ </html>',
          status: 'pending',
        })
        setInteractionScores({ verification: 30, alignment: 85, steerability: 75 })
        setBuildPhase('verification')
        // Brief delay before showing the verification overlay
        setTimeout(() => {
          useStore.getState().setShowVerificationPanel(true)
        }, 500)
      }
    )
  }, [technicalProposal, setTechnicalProposal, setWorkspaceTab, updateAgent, resetAgents,
    setBuildPhase, addVerificationArtifact, setInteractionScores])

  // --- Render ---

  // Context wizard is a full-screen overlay
  if (appView === 'context-wizard') {
    return <ContextWizard />
  }

  // Landing page — problem input
  if (appView === 'landing') {
    return (
      <div className="h-screen flex flex-col bg-[#0e0e10] text-zinc-200">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-3 border-b border-zinc-800 bg-[#111113]">
          <div className="flex items-center gap-3">
            <Zap size={20} className="text-indigo-400" />
            <span className="font-bold text-sm bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              CloneAI
            </span>
          </div>
          <div className="flex items-center gap-3">
            {appSessions.length > 0 && (
              <button
                onClick={toggleSessionSidebar}
                className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg transition-colors border bg-zinc-800/50 text-zinc-400 border-zinc-700/50 hover:text-indigo-400 hover:border-indigo-500/30"
              >
                <History size={12} />
                Sessions ({appSessions.length})
              </button>
            )}
            <button
              onClick={() => setAppView('context-wizard')}
              className={`flex items-center gap-2 text-xs px-3 py-1.5 rounded-lg transition-colors border ${
                enterpriseContext.configured
                  ? 'bg-green-500/10 text-green-400 border-green-500/30'
                  : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30 hover:bg-indigo-500/20'
              }`}
            >
              <Settings size={12} />
              {enterpriseContext.configured
                ? `Enterprise Context: Configured ✅`
                : 'Set up context →'
              }
            </button>
          </div>
        </div>
        <div className="flex-1 flex overflow-hidden">
          {sessionSidebarOpen && <SessionList />}
          <ProjectInput onSubmit={handleProblemSubmit} />
        </div>
      </div>
    )
  }

  // Workspace view — full IDE layout
  return (
    <div className="h-screen flex flex-col bg-[#0e0e10] text-zinc-200">
      {/* Top Bar — navigation, workspace tabs, and panel toggles */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800 bg-[#111113]">
        <div className="flex items-center gap-3">
          <button onClick={toggleSidebar} className="text-zinc-500 hover:text-indigo-400">
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
          {/* Logo / home button — resets to landing */}
          <button onClick={() => { setAppView('landing'); setActiveProject(null); setTechnicalProposal(null) }} className="flex items-center gap-2">
            <Zap size={18} className="text-indigo-400" />
            <span className="font-bold text-sm bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              CloneAI
            </span>
          </button>
          {/* Breadcrumb: active project name */}
          {activeProject && (
            <>
              <span className="text-zinc-700">/</span>
              <span className="text-sm text-zinc-400 truncate max-w-[200px]">{activeProject.name}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* Workspace tab switcher: Proposal / Agents / Code */}
          <div className="flex items-center bg-zinc-800/50 rounded-lg p-0.5 mr-2">
            <button
              onClick={() => setWorkspaceTab('proposal')}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md transition-colors ${
                workspaceTab === 'proposal' ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <FileSearch size={13} />
              Proposal
            </button>
            <button
              onClick={() => setWorkspaceTab('agents')}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md transition-colors ${
                workspaceTab === 'agents' ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Users size={13} />
              Agents
            </button>
            <button
              onClick={() => setWorkspaceTab('code')}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-md transition-colors ${
                workspaceTab === 'code' ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <Code2 size={13} />
              Code
            </button>
          </div>

          {/* Enterprise context status badge */}
          <button
            onClick={() => setAppView('context-wizard')}
            className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg transition-colors border ${
              enterpriseContext.configured
                ? 'bg-green-500/10 text-green-400 border-green-500/20'
                : 'text-indigo-400 border-indigo-500/30'
            }`}
          >
            <Settings size={12} />
            {enterpriseContext.configured ? 'Context ✅' : 'Context →'}
          </button>

          {/* Panel toggle buttons */}
          <button
            onClick={toggleSessionSidebar}
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
              sessionSidebarOpen ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <History size={14} />
            Sessions
          </button>
          <button
            onClick={() => setShowPreferenceMemory(true)}
            className="flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors text-zinc-600 hover:text-purple-400"
          >
            <Brain size={14} />
            Memory
          </button>
          <button
            onClick={toggleDesignDoc}
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
              designDocOpen ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <FileText size={14} />
            Design Doc
          </button>
          <button
            onClick={toggleDashboard}
            className={`flex items-center gap-1 text-xs px-2 py-1 rounded transition-colors ${
              dashboardOpen ? 'bg-indigo-500/20 text-indigo-400' : 'text-zinc-600 hover:text-zinc-400'
            }`}
          >
            <Activity size={14} />
            Activity
          </button>
        </div>
      </div>

      {/* Main Content — varies by active workspace tab */}
      <div className="flex-1 flex overflow-hidden">
        {/* Session sidebar */}
        <SessionList />
        {/* Code tab: file tree + editor + preview + optional side panels */}
        {workspaceTab === 'code' && (
          <>
            <FileTree />
            <CodeEditor />
            <Preview />
            <Dashboard />
            <DesignDoc />
          </>
        )}
        {/* Proposal tab: technical proposal review & approval */}
        {workspaceTab === 'proposal' && technicalProposal && (
          <TechnicalProposal
            proposal={technicalProposal}
            onApprove={handleApprove}
            onRequestChanges={() => {}}
          />
        )}
        {/* Agents tab: multi-agent orchestration view + control points */}
        {workspaceTab === 'agents' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-auto">
              <AgentOrchestration />
            </div>
            {/* Show control points inline during build phase */}
            {buildPhase === 'building' && controlPoints.length > 0 && (
              <div className="border-t border-zinc-800 p-4 max-h-[300px] overflow-auto">
                <ControlPoints />
              </div>
            )}
          </div>
        )}
        {/* Chat panel is always visible in the workspace */}
        <ChatPanel />
      </div>

      {/* Interaction Score Bar — 4-pillar quality metrics at the bottom */}
      <InteractionScore />

      {/* Modal Overlays — shown based on build phase */}
      {showIntentResolver && <IntentResolver />}
      {showVerificationPanel && <VerificationPanel />}
      {showPreferenceMemory && <PreferenceMemory />}
    </div>
  )
}
