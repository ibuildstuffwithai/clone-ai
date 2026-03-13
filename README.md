# CloneAI — Enterprise Software Built Through Conversation

> AI coding agent with human-centered interaction quality scoring. Built on research from CMU, Stanford, Princeton & UIUC.

![Next.js](https://img.shields.io/badge/Next.js-14-black) ![React](https://img.shields.io/badge/React-18-blue) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8) ![Supabase](https://img.shields.io/badge/Supabase-Backend-3ecf8e)

---

## What is CloneAI?

CloneAI is a conversational enterprise app builder that treats **human-agent collaboration** as the core product — not just autonomous code generation.

Every coding agent today optimizes for autonomy. CloneAI optimizes for **interaction quality** — making sure the AI understands your intent, lets you steer decisions, proves its work in the right format, and learns your preferences over time.

Based on the research paper: *"Humans are Missing from AI Coding Agent Research"* (Wang et al., 2026 — CMU/Stanford/Princeton/UIUC).

---

## Core Systems

### 🏢 Enterprise Context Collection
5-step onboarding wizard that captures your organization's DNA before any code is written:

1. **Organization Profile** — Company, industry, team size, tech stack
2. **Infrastructure** — Cloud provider, databases, APIs, auth, CI/CD
3. **Compliance & Security** — HIPAA, SOC2, GDPR, data residency
4. **Design Standards** — UI framework, color scheme, component library, coding conventions
5. **Data Sources** — Toggle connectors: Salesforce, Snowflake, GitHub, Jira, ServiceNow, etc.

Every AI output respects your enterprise context automatically.

### 📋 Technical Proposal System
Before any code runs, CloneAI generates a reviewable engineering document:

- **Requirements Interpretation** — What the AI understood from your prompt
- **Architecture Plan** — Component structure, data flow, patterns chosen
- **Technology Choices** — Justified by your enterprise context ("Using PostgreSQL because your org uses AWS RDS")
- **Integration Points** — Which existing systems it connects to
- **Compliance Checklist** — Auto-checked against your requirements
- **Trade-offs & Risks** — What it chose NOT to do and why

Senior engineers can review and approve before a single line of code is written.

### 🤖 Agent Orchestration
5 specialized AI agents work like a real engineering team:

| Agent | Role |
|-------|------|
| 🎨 UX Agent | Interface design, user flows |
| ⚛️ Frontend Agent | Components, state management |
| ⚙️ Backend Agent | APIs, data models, business logic |
| 🔒 Security Agent | Compliance checks, auth, vulnerabilities |
| 🔌 Integration Agent | Connecting to existing systems |

Real-time dashboard shows each agent's status, progress, and output.

---

## 🎯 4-Pillar Interaction Quality System

The core differentiator. Each pillar is both a **live score** and an **active intervention** that catches problems before they become bad code.

### Pillar 1: Task Alignment (Intent Resolution)
> "Did the AI understand what I meant?"

- Parses every prompt into structured requirements
- Identifies ambiguities and unstated constraints
- Generates targeted clarifying questions
- **Blocks coding until intent is confirmed**
- Score: `Intent match % | Clarifications needed | First-attempt acceptance rate`

### Pillar 2: Steerability (Control Points)
> "Can I redirect the AI mid-flight?"

- Auto-detects architecture decisions during build
- Presents A/B choices with trade-offs at decision boundaries
- User sets autonomy level per decision type
- **Prevents wrong architecture choices silently passing through**
- Score: `Control points offered | User overrides | Silent decisions`

### Pillar 3: Verification (Shapeshifting Proof)
> "Can I easily check if this is right?"

- Auto-detects output type and shows the RIGHT verification:
  - Web UI → Live browser preview
  - API → Test request/response
  - Data pipeline → Flow diagram + sample output
  - Styling → Visual before/after diff
- **No more reading raw code to verify correctness**
- Score: `Verification artifacts generated | Time to verify | Approval rate`

### Pillar 4: Adaptability (Preference Memory)
> "Does it learn my standards over time?"

- Captures preferences: code style, tech stack, UI patterns, architecture rules
- Persists across sessions — tell it once, enforced forever
- Conflict detection when new preferences contradict existing ones
- **Eliminates "prompt fatigue" — no re-stating requirements every session**
- Score: `Preferences captured | Reused from memory | Corrections vs previous session`

### Overall Interaction Quality Score
Weighted composite of all 4 pillars. Displayed per job. The thesis: **better interaction = better code**.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 14 (App Router) |
| UI | React 18 + Tailwind CSS |
| State | Zustand |
| Code Editor | Monaco Editor |
| AI | Anthropic Claude API (streaming via SSE) |
| Backend | Supabase (PostgreSQL, Auth, Realtime) |
| Language | TypeScript 5 |
| Font | Inter |
| Theme | Dark (#0e0e10), Indigo/Purple accents |

---

## Supabase Backend

Full persistence layer powered by Supabase (PostgreSQL + RLS).

### Tables

| Table | Purpose |
|-------|---------|
| `projects` | Project metadata, status, context data, technical proposals |
| `preferences` | Learned user preferences with confidence scoring |
| `user_context` | Enterprise context from the 5-step wizard (org, infra, compliance, design, data) |
| `session_history` | Chat session messages per project |
| `interaction_scores` | 4-pillar scores per project (alignment, steerability, verification, adaptability) |

All tables include Row-Level Security (RLS) policies scoped to `user_id`.

### Mock Mode

If `NEXT_PUBLIC_SUPABASE_URL` is not set, the app falls back to local Zustand state — no backend required. Every feature works in mock mode for development and demos.

### Migrations

SQL migrations live in `supabase/migrations/`. Apply them with the Supabase CLI:

```bash
supabase db push
```

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Install
```bash
cd clone-ai
npm install
```

### Environment Variables
```bash
# .env.local
ANTHROPIC_API_KEY=sk-ant-...          # Optional — app works in mock mode without it
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```

### Run Locally
```bash
npm run dev
# → http://localhost:3000
```

### Build
```bash
npm run build
npm start
```

---

## Project Structure

```
clone-ai/
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Main layout — landing / context wizard / workspace
│   │   ├── layout.tsx                  # Root layout, fonts, metadata
│   │   ├── globals.css                 # Tailwind + global styles
│   │   └── api/
│   │       └── chat/
│   │           └── route.ts            # Anthropic API — SSE streaming, context injection
│   ├── components/
│   │   ├── ContextWizard.tsx           # 5-step enterprise context onboarding
│   │   ├── ProjectInput.tsx            # Problem description input (landing page)
│   │   ├── TechnicalProposal.tsx       # Reviewable engineering design document
│   │   ├── AgentOrchestration.tsx      # 5-agent team dashboard
│   │   ├── InteractionScore.tsx        # 4-pillar live scoring panel
│   │   ├── IntentResolver.tsx          # Active alignment — intent confirmation
│   │   ├── ControlPoints.tsx           # Active steerability — decision surfacing
│   │   ├── VerificationPanel.tsx       # Shapeshifting verification artifacts
│   │   ├── PreferenceMemory.tsx        # Adaptability — cross-session preferences
│   │   ├── ChatPanel.tsx               # AI chat with streaming + protocol parsing
│   │   ├── CodeEditor.tsx              # Monaco code editor
│   │   ├── FileTree.tsx                # Project file explorer
│   │   ├── Preview.tsx                 # Live preview iframe
│   │   ├── Dashboard.tsx               # Engineering activity dashboard
│   │   └── DesignDoc.tsx               # Per-job technical design document
│   ├── store/
│   │   └── useStore.ts                 # Zustand — all app state
│   └── lib/
│       └── supabase.ts                 # Supabase client
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── next.config.mjs
└── README.md
```

---

## Architecture

```
User Prompt
    │
    ▼
┌─────────────────────┐
│  Intent Resolver     │ ← Pillar 1: Alignment
│  Parse → Clarify →   │
│  Confirm             │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Technical Proposal  │
│  Architecture +      │
│  Trade-offs          │
│  [Approve / Edit]    │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Agent Orchestration │ ← Pillar 2: Steerability
│  UX → Frontend →     │   (Control points at
│  Backend → Security → │    decision boundaries)
│  Integration         │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Verification Panel  │ ← Pillar 3: Verification
│  Auto-detect output  │   (Right proof format
│  type → Show proof   │    per output type)
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Preference Memory   │ ← Pillar 4: Adaptability
│  Learn → Store →     │   (Persist across sessions)
│  Apply next time     │
└─────────┬───────────┘
          │
          ▼
    Interaction Quality Score (0-100)
```

---

## Research Foundation

Based on: **"Position: Humans are Missing from AI Coding Agent Research"**
- Authors: Zora Zhiruo Wang, John Yang, Kilian Lieret, et al.
- Institutions: Carnegie Mellon, Stanford, Princeton, UIUC
- Paper: [zorazrw.github.io/files/position-haicode.pdf](https://zorazrw.github.io/files/position-haicode.pdf)

Key thesis: *"AI coding agent research is fixated on autonomous task completion, treating benchmark difficulty as a proxy for practical value. The next meaningful breakthroughs lie not in what agents can do solo, but in their interplay with human developers."*

---

## Inspired By

- [Solve.ai](https://solve.ai) — Enterprise software built through conversation (Steve Basher, ex-Palantir)
- Palantir's Forward Deployed Engineer model
- The shift from autonomous agents → human-centered agents

---

## Knowledge Base (ByteRover)

Project architecture and decisions are stored in `.brv/context-tree/` for AI agent memory:

```
.brv/context-tree/structure/
├── clone_ai/
│   └── cloneai_architecture.md    # Architecture, tech stack, quality system
└── holly_code/
    └── holly_code_architecture.md # Holly Code base architecture
```

Query with: `brv query "CloneAI architecture"`
Curate with: `brv curate "New pattern or decision"`

---

## Status

| Feature | Status |
|---------|--------|
| Context Collection Wizard | ✅ Complete |
| Technical Proposal System | ✅ Complete |
| Agent Orchestration Dashboard | ✅ Complete |
| 4-Pillar Interaction Quality | ✅ Complete |
| Mock Mode (no API keys) | ✅ Complete |
| Supabase Backend | ✅ Complete |
| Inline Code Documentation | ✅ Complete |
| Vercel Deployment | ⏳ Pending (token refresh) |

---

## License

MIT

---

*Built by the CloneAI team. Every line of code optimized for human-agent collaboration, not just automation.*
