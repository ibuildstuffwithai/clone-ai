/**
 * @file ContextWizard.tsx — Multi-step enterprise context configuration wizard.
 *
 * A 5-step form that collects organizational details used to tailor
 * AI-generated code to the user's enterprise environment:
 *   Step 0: Organization (name, industry, team size, tech stack)
 *   Step 1: Infrastructure (cloud, databases, APIs, auth, CI/CD)
 *   Step 2: Compliance (frameworks, data residency, auth requirements)
 *   Step 3: Design Standards (UI framework, colors, component lib, coding standards)
 *   Step 4: Data Sources (connected third-party systems)
 *
 * On completion, saves the full EnterpriseContext to the Zustand store
 * and returns to the landing page.
 */

'use client'

import { useState } from 'react'
import { Building2, Server, Shield, Palette, Database, ChevronRight, ChevronLeft, Check, X, Zap } from 'lucide-react'
import { useStore, type EnterpriseContext } from '@/store/useStore'

// --- Option Lists ---
// These constants define the selectable options for each wizard step.

const INDUSTRIES = ['Technology', 'Financial Services', 'Healthcare', 'Manufacturing', 'Retail', 'Energy', 'Government', 'Education', 'Media', 'Logistics']
const TEAM_SIZES = ['1-10', '11-50', '51-200', '201-1000', '1000+']
const TECH_STACKS = ['React', 'Angular', 'Vue', 'Next.js', 'Python', 'Node.js', 'Java', 'Go', '.NET', 'Ruby', 'PHP', 'Rust']
const CLOUD_PROVIDERS = ['AWS', 'GCP', 'Azure', 'On-Premise', 'Hybrid']
const DATABASES_LIST = ['PostgreSQL', 'MySQL', 'MongoDB', 'DynamoDB', 'Redis', 'Snowflake', 'BigQuery', 'SQL Server', 'Oracle', 'Elasticsearch']
const AUTH_PROVIDERS_LIST = ['Okta', 'Auth0', 'Azure AD', 'AWS Cognito', 'LDAP', 'SAML', 'Custom SSO']
const CICD_LIST = ['GitHub Actions', 'GitLab CI', 'Jenkins', 'CircleCI', 'ArgoCD', 'Terraform', 'Pulumi', 'AWS CodePipeline']
const API_LIST = ['REST', 'GraphQL', 'gRPC', 'WebSocket', 'SOAP']
const COMPLIANCE_LIST = ['HIPAA', 'SOC 2', 'GDPR', 'PCI DSS', 'ISO 27001', 'FedRAMP', 'CCPA', 'SOX']
const AUTH_REQS = ['MFA Required', 'SSO Only', 'Role-Based Access', 'API Key Auth', 'OAuth 2.0', 'Zero Trust']
const DATA_RESIDENCY = ['US Only', 'EU Only', 'Multi-Region', 'No Requirement']
const UI_FRAMEWORKS = ['Tailwind CSS', 'Material UI', 'Chakra UI', 'Ant Design', 'Shadcn/ui', 'Bootstrap', 'Custom Design System']
const COMPONENT_LIBS = ['Radix UI', 'Headless UI', 'React Aria', 'Mantine', 'None / Custom']
const CODING_STANDARDS_LIST = ['TypeScript Strict', 'ESLint Airbnb', 'Prettier', 'Conventional Commits', 'TDD Required', 'Code Review Required', 'Documentation Required']
const DATA_SOURCES_LIST = [
  { name: 'Salesforce', icon: '☁️', desc: 'CRM & Sales Data' },
  { name: 'Snowflake', icon: '❄️', desc: 'Data Warehouse' },
  { name: 'GitHub', icon: '🐙', desc: 'Source Code & Issues' },
  { name: 'Jira', icon: '📋', desc: 'Project Management' },
  { name: 'ServiceNow', icon: '🔧', desc: 'IT Service Management' },
  { name: 'SAP', icon: '🏢', desc: 'ERP System' },
  { name: 'Slack', icon: '💬', desc: 'Team Communication' },
  { name: 'Datadog', icon: '🐕', desc: 'Monitoring & Observability' },
  { name: 'Stripe', icon: '💳', desc: 'Payments' },
  { name: 'HubSpot', icon: '🧲', desc: 'Marketing & CRM' },
  { name: 'AWS S3', icon: '🪣', desc: 'Object Storage' },
  { name: 'Tableau', icon: '📊', desc: 'Business Intelligence' },
]

// Wizard step metadata for the sidebar navigation
const steps = [
  { icon: Building2, title: 'Organization', desc: 'Tell us about your company' },
  { icon: Server, title: 'Infrastructure', desc: 'Your technical environment' },
  { icon: Shield, title: 'Compliance', desc: 'Security & compliance needs' },
  { icon: Palette, title: 'Design Standards', desc: 'UI & coding preferences' },
  { icon: Database, title: 'Data Sources', desc: 'Connect your systems' },
]

// --- Reusable Selection Components ---

/** Multi-select chip group — toggles items on/off in an array. */
function ChipSelect({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onToggle(opt)}
          className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
            selected.includes(opt)
              ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
              : 'bg-zinc-800/50 text-zinc-400 border border-zinc-700/50 hover:border-zinc-600'
          }`}
        >
          {selected.includes(opt) && <Check size={12} className="inline mr-1" />}
          {opt}
        </button>
      ))}
    </div>
  )
}

/** Single-select radio-style button group. */
function RadioSelect({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onSelect(opt)}
          className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
            selected === opt
              ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
              : 'bg-zinc-800/50 text-zinc-400 border border-zinc-700/50 hover:border-zinc-600'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  )
}

// --- Main Component ---

/**
 * ContextWizard — full-screen multi-step form. Collects enterprise context
 * and saves it to the global store on completion.
 */
export default function ContextWizard() {
  const { setAppView, setEnterpriseContext } = useStore()
  const [step, setStep] = useState(0)

  // --- Form State (one group per wizard step) ---
  // Step 0: Organization
  const [orgName, setOrgName] = useState('')
  const [industry, setIndustry] = useState('')
  const [teamSize, setTeamSize] = useState('')
  const [techStack, setTechStack] = useState<string[]>([])

  // Step 1: Infrastructure
  const [databases, setDatabases] = useState<string[]>([])
  const [apis, setApis] = useState<string[]>([])
  const [authProviders, setAuthProviders] = useState<string[]>([])
  const [cicd, setCicd] = useState<string[]>([])
  const [cloud, setCloud] = useState<string[]>([])

  // Step 2: Compliance
  const [compFrameworks, setCompFrameworks] = useState<string[]>([])
  const [dataResidency, setDataResidency] = useState('')
  const [authReqs, setAuthReqs] = useState<string[]>([])

  // Step 3: Design Standards
  const [uiFramework, setUiFramework] = useState('')
  const [colorScheme, setColorScheme] = useState('')
  const [componentLib, setComponentLib] = useState('')
  const [codingStandards, setCodingStandards] = useState<string[]>([])

  // Step 4: Data Sources
  const [connectedSources, setConnectedSources] = useState<string[]>([])

  /** Helper to toggle an item in a multi-select array. */
  const toggle = (arr: string[], setArr: (v: string[]) => void, val: string) => {
    setArr(arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val])
  }

  /** Assembles all form state into an EnterpriseContext and saves it. */
  const handleComplete = () => {
    const ctx: EnterpriseContext = {
      configured: true,
      organization: { name: orgName, industry, teamSize, techStack },
      infrastructure: { databases, apis, authProviders, cicd, cloud },
      compliance: { frameworks: compFrameworks, dataResidency, authRequirements: authReqs },
      designStandards: { uiFramework, colorScheme, componentLibrary: componentLib, codingStandards },
      dataSources: { connected: connectedSources },
    }
    setEnterpriseContext(ctx)
    setAppView('landing')
  }

  // --- Render ---
  return (
    <div className="h-screen flex flex-col bg-[#0e0e10] text-zinc-200">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800">
        <div className="flex items-center gap-3">
          <Zap size={20} className="text-indigo-400" />
          <span className="font-semibold text-sm bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
            CloneAI
          </span>
          <span className="text-zinc-600 text-sm">/ Enterprise Context Setup</span>
        </div>
        <button
          onClick={() => setAppView('landing')}
          className="text-zinc-500 hover:text-zinc-300 p-1"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Step sidebar — navigation between wizard steps */}
        <div className="w-64 border-r border-zinc-800 bg-[#111113] p-4">
          <div className="space-y-1">
            {steps.map((s, i) => (
              <button
                key={i}
                onClick={() => setStep(i)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all ${
                  i === step
                    ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/30'
                    : i < step
                    ? 'text-zinc-400 hover:bg-zinc-800/50'
                    : 'text-zinc-600 hover:bg-zinc-800/30'
                }`}
              >
                <s.icon size={16} className={i === step ? 'text-indigo-400' : i < step ? 'text-green-500' : 'text-zinc-600'} />
                <div>
                  <div className="text-sm font-medium">{s.title}</div>
                  <div className="text-[11px] text-zinc-600">{s.desc}</div>
                </div>
                {/* Checkmark for completed steps */}
                {i < step && <Check size={14} className="ml-auto text-green-500" />}
              </button>
            ))}
          </div>
        </div>

        {/* Step content area */}
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-2xl mx-auto">
            {/* Step 0: Organization */}
            {step === 0 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Organization Profile</h2>
                  <p className="text-sm text-zinc-500">Help CloneAI understand your company so generated software matches your standards.</p>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Company Name</label>
                  <input
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Acme Corp"
                    className="w-full bg-zinc-800/50 border border-zinc-700/50 rounded-lg px-4 py-2.5 text-sm text-zinc-200 outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Industry</label>
                  <RadioSelect options={INDUSTRIES} selected={industry} onSelect={setIndustry} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Team Size</label>
                  <RadioSelect options={TEAM_SIZES} selected={teamSize} onSelect={setTeamSize} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Tech Stack</label>
                  <ChipSelect options={TECH_STACKS} selected={techStack} onToggle={(v) => toggle(techStack, setTechStack, v)} />
                </div>
              </div>
            )}

            {/* Step 1: Infrastructure */}
            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Infrastructure</h2>
                  <p className="text-sm text-zinc-500">What systems and services does your organization use?</p>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Cloud Providers</label>
                  <ChipSelect options={CLOUD_PROVIDERS} selected={cloud} onToggle={(v) => toggle(cloud, setCloud, v)} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Databases</label>
                  <ChipSelect options={DATABASES_LIST} selected={databases} onToggle={(v) => toggle(databases, setDatabases, v)} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">API Protocols</label>
                  <ChipSelect options={API_LIST} selected={apis} onToggle={(v) => toggle(apis, setApis, v)} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Auth Providers</label>
                  <ChipSelect options={AUTH_PROVIDERS_LIST} selected={authProviders} onToggle={(v) => toggle(authProviders, setAuthProviders, v)} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">CI/CD & Infrastructure</label>
                  <ChipSelect options={CICD_LIST} selected={cicd} onToggle={(v) => toggle(cicd, setCicd, v)} />
                </div>
              </div>
            )}

            {/* Step 2: Compliance */}
            {step === 2 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Compliance & Security</h2>
                  <p className="text-sm text-zinc-500">Generated software will automatically include compliance requirements.</p>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Compliance Frameworks</label>
                  <ChipSelect options={COMPLIANCE_LIST} selected={compFrameworks} onToggle={(v) => toggle(compFrameworks, setCompFrameworks, v)} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Data Residency</label>
                  <RadioSelect options={DATA_RESIDENCY} selected={dataResidency} onSelect={setDataResidency} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Authentication Requirements</label>
                  <ChipSelect options={AUTH_REQS} selected={authReqs} onToggle={(v) => toggle(authReqs, setAuthReqs, v)} />
                </div>
              </div>
            )}

            {/* Step 3: Design Standards */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Design Standards</h2>
                  <p className="text-sm text-zinc-500">Ensure all generated UI matches your organization&apos;s design language.</p>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">UI Framework</label>
                  <RadioSelect options={UI_FRAMEWORKS} selected={uiFramework} onSelect={setUiFramework} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Color Scheme</label>
                  <div className="flex gap-3">
                    {['Light', 'Dark', 'System', 'Brand Custom'].map((opt) => (
                      <button
                        key={opt}
                        onClick={() => setColorScheme(opt)}
                        className={`px-4 py-2 rounded-lg text-sm transition-all ${
                          colorScheme === opt
                            ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                            : 'bg-zinc-800/50 text-zinc-400 border border-zinc-700/50 hover:border-zinc-600'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Component Library</label>
                  <RadioSelect options={COMPONENT_LIBS} selected={componentLib} onSelect={setComponentLib} />
                </div>
                <div>
                  <label className="block text-sm text-zinc-400 mb-2">Coding Standards</label>
                  <ChipSelect options={CODING_STANDARDS_LIST} selected={codingStandards} onToggle={(v) => toggle(codingStandards, setCodingStandards, v)} />
                </div>
              </div>
            )}

            {/* Step 4: Data Sources */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-1">Data Sources</h2>
                  <p className="text-sm text-zinc-500">Connect to your existing systems. CloneAI will build integrations automatically.</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {DATA_SOURCES_LIST.map((src) => (
                    <button
                      key={src.name}
                      onClick={() => toggle(connectedSources, setConnectedSources, src.name)}
                      className={`flex items-center gap-3 p-4 rounded-xl border transition-all text-left ${
                        connectedSources.includes(src.name)
                          ? 'bg-indigo-500/10 border-indigo-500/40'
                          : 'bg-zinc-800/30 border-zinc-700/50 hover:border-zinc-600'
                      }`}
                    >
                      <span className="text-2xl">{src.icon}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-zinc-200">{src.name}</div>
                        <div className="text-[11px] text-zinc-500">{src.desc}</div>
                      </div>
                      {/* Toggle switch visual */}
                      <div className={`w-10 h-5 rounded-full transition-colors relative ${
                        connectedSources.includes(src.name) ? 'bg-indigo-500' : 'bg-zinc-700'
                      }`}>
                        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-transform ${
                          connectedSources.includes(src.name) ? 'translate-x-5' : 'translate-x-0.5'
                        }`} />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer — navigation buttons and step indicators */}
      <div className="flex items-center justify-between px-8 py-4 border-t border-zinc-800 bg-[#111113]">
        <button
          onClick={() => step > 0 ? setStep(step - 1) : setAppView('landing')}
          className="flex items-center gap-2 text-sm text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          <ChevronLeft size={16} />
          {step > 0 ? 'Previous' : 'Cancel'}
        </button>
        {/* Step dots */}
        <div className="flex items-center gap-2 text-xs text-zinc-600">
          {steps.map((_, i) => (
            <div key={i} className={`w-2 h-2 rounded-full ${i <= step ? 'bg-indigo-500' : 'bg-zinc-700'}`} />
          ))}
        </div>
        {step < 4 ? (
          <button
            onClick={() => setStep(step + 1)}
            className="flex items-center gap-2 text-sm bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2 rounded-lg transition-colors"
          >
            Next
            <ChevronRight size={16} />
          </button>
        ) : (
          <button
            onClick={handleComplete}
            className="flex items-center gap-2 text-sm bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white px-5 py-2 rounded-lg transition-all"
          >
            <Check size={16} />
            Complete Setup
          </button>
        )}
      </div>
    </div>
  )
}
