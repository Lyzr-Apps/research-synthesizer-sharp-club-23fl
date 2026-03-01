'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { FiBookOpen, FiMenu, FiX } from 'react-icons/fi'
import { callAIAgent } from '@/lib/aiAgent'
import Sidebar from './sections/Sidebar'
import Dashboard from './sections/Dashboard'
import ReportView from './sections/ReportView'

// --- Types ---

interface ResearchReport {
  id: string
  topic: string
  focusAreas?: string
  date: string
  executiveSummary: string
  findings: Array<{ theme: string; content: string; citations: string[] }>
  viewpoints: Array<{ topic: string; viewpoint_a: string; viewpoint_a_sources: string; viewpoint_b: string; viewpoint_b_sources: string }>
  citations: Array<{ number: number; source_name: string; url: string; credibility: string; description: string }>
  totalSources: number
  confidenceScore: number
  limitations: string
  actionableInsights: string
  pdfUrl?: string
  sessionId: string
}

// --- Constants ---

const MANAGER_AGENT_ID = '69a444663cacca93427ba8b1'
const STORAGE_KEY = 'deep-research-reports'

// --- Sample Data ---

const SAMPLE_REPORTS: ResearchReport[] = [
  {
    id: 'sample-1',
    topic: 'The Impact of Artificial Intelligence on Healthcare Diagnostics',
    focusAreas: 'Economic implications, ethical considerations, recent breakthroughs',
    date: new Date(Date.now() - 86400000).toISOString(),
    executiveSummary: 'Artificial intelligence is rapidly transforming healthcare diagnostics, with machine learning models now achieving diagnostic accuracy comparable to or exceeding that of experienced clinicians in several specialties. This research examines the current landscape of AI-powered diagnostic tools, their clinical validation, regulatory challenges, and potential impact on healthcare delivery and costs.\n\nKey findings indicate that **deep learning algorithms** have demonstrated particular promise in radiology, pathology, and dermatology, with FDA-cleared AI devices growing from 29 in 2020 to over 500 by 2024.',
    findings: [
      { theme: 'Diagnostic Accuracy Improvements', content: 'Studies across 14 medical specialties show AI-assisted diagnosis improves accuracy by 11-15% on average [1]. In radiology, convolutional neural networks detect lung nodules with 94.5% sensitivity, compared to 65.4% for unassisted radiologists [2]. However, these results are often from controlled settings and may not fully translate to clinical practice.', citations: ['Nature Medicine 2024', 'Radiology AI Review 2023'] },
      { theme: 'Regulatory and Ethical Framework', content: 'The FDA has approved over 500 AI/ML-enabled medical devices as of 2024 [3]. The European Union AI Act classifies diagnostic AI as "high-risk," requiring extensive clinical validation [4]. Key ethical concerns include algorithmic bias, particularly in underrepresented populations, and the question of liability when AI-assisted diagnoses prove incorrect.', citations: ['FDA Device Database', 'EU AI Act Analysis'] },
      { theme: 'Economic Impact Assessment', content: 'Implementation of AI diagnostics could reduce healthcare costs by $150 billion annually in the US by 2026 [5]. However, initial deployment costs average $2.5-5 million per hospital system. The ROI timeline is typically 18-36 months, with pathology and radiology departments seeing the fastest returns.', citations: ['McKinsey Health Report', 'Hospital Economics Journal'] },
    ],
    viewpoints: [
      { topic: 'AI Replacing vs. Augmenting Clinicians', viewpoint_a: 'AI will primarily serve as an augmentation tool, enhancing clinician capabilities without replacing them. The "human in the loop" model ensures patient safety and maintains the therapeutic relationship.', viewpoint_a_sources: 'AMA Position Paper, JAMA Editorial 2024', viewpoint_b: 'AI will inevitably replace certain diagnostic roles, particularly in specialties like radiology and pathology. Resistance to this transition will only delay cost savings and improved patient outcomes.', viewpoint_b_sources: 'Stanford HAI Report, Vinod Khosla Commentary' },
    ],
    citations: [
      { number: 1, source_name: 'Nature Medicine', url: 'https://nature.com/nm', credibility: 'High', description: 'Peer-reviewed journal study on AI diagnostic accuracy across 14 specialties' },
      { number: 2, source_name: 'Radiology AI Review', url: 'https://radiology.org', credibility: 'High', description: 'Comprehensive review of CNN performance in lung nodule detection' },
      { number: 3, source_name: 'FDA Device Database', url: 'https://fda.gov', credibility: 'High', description: 'Official FDA registry of approved AI/ML medical devices' },
      { number: 4, source_name: 'EU AI Act Analysis', url: 'https://europa.eu', credibility: 'Medium', description: 'Analysis of EU regulatory framework for AI in healthcare' },
      { number: 5, source_name: 'McKinsey Health Report', url: 'https://mckinsey.com', credibility: 'Medium', description: 'Economic impact assessment of AI in US healthcare system' },
    ],
    totalSources: 5,
    confidenceScore: 0.87,
    limitations: 'This analysis is limited by the rapidly evolving nature of AI technology, the predominance of studies from Western healthcare systems, and the relatively short follow-up periods for most clinical AI implementations. Additionally, many industry-funded studies may carry potential bias.',
    actionableInsights: '**For Healthcare Administrators:**\n- Begin with pilot programs in radiology and pathology departments\n- Budget $2.5-5M for initial deployment per hospital system\n- Expect 18-36 month ROI timeline\n\n**For Clinicians:**\n- Engage with AI training programs early\n- Focus on developing skills in AI oversight and validation\n- Participate in clinical validation studies\n\n**For Policymakers:**\n- Prioritize algorithmic bias testing requirements\n- Establish clear liability frameworks for AI-assisted diagnoses\n- Fund research into AI performance in diverse populations',
    pdfUrl: undefined,
    sessionId: 'sample-session-1',
  },
]

// --- ErrorBoundary ---

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Page ---

export default function Page() {
  // Screen state
  const [screen, setScreen] = useState<'dashboard' | 'report'>('dashboard')
  const [activeReport, setActiveReport] = useState<ResearchReport | null>(null)
  const [reports, setReports] = useState<ResearchReport[]>([])

  // Research state
  const [isLoading, setIsLoading] = useState(false)
  const [loadingStage, setLoadingStage] = useState(0)
  const [loadingTopic, setLoadingTopic] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // UI state
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [useSampleData, setUseSampleData] = useState(false)

  // Refs for loading stage timer
  const stageTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const cancelledRef = useRef(false)

  // Load reports from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setReports(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  // Save reports to localStorage
  const saveReports = useCallback((newReports: ResearchReport[]) => {
    setReports(newReports)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newReports))
    } catch {
      // ignore
    }
  }, [])

  // Handle research start
  const handleStartResearch = useCallback(async (topic: string, focusAreas: string) => {
    setIsLoading(true)
    setLoadingStage(0)
    setLoadingTopic(topic)
    setErrorMessage('')
    cancelledRef.current = false
    setActiveAgentId(MANAGER_AGENT_ID)

    // Stage advancement timer
    const startTime = Date.now()
    stageTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime
      if (elapsed > 35000) setLoadingStage(2)
      else if (elapsed > 15000) setLoadingStage(1)
    }, 1000)

    try {
      const message = focusAreas
        ? `Research topic: ${topic}\n\nFocus areas: ${focusAreas}`
        : `Research topic: ${topic}`

      const sessionId = Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
      const result = await callAIAgent(message, MANAGER_AGENT_ID, { session_id: sessionId })

      if (cancelledRef.current) return

      if (result.success) {
        const data = result?.response?.result
        const executiveSummary = data?.executive_summary ?? ''
        const findings = Array.isArray(data?.detailed_findings) ? data.detailed_findings : []
        const viewpoints = Array.isArray(data?.conflicting_viewpoints) ? data.conflicting_viewpoints : []
        const citations = Array.isArray(data?.citations) ? data.citations : []
        const totalSources = data?.total_sources ?? 0
        const confidenceScore = data?.confidence_score ?? 0
        const limitations = data?.limitations ?? ''
        const actionableInsights = data?.actionable_insights ?? ''

        // PDF from module_outputs (top-level)
        const artifacts = result?.module_outputs?.artifact_files
        const pdfUrl = Array.isArray(artifacts) && artifacts.length > 0
          ? artifacts[0]?.file_url
          : undefined

        const newReport: ResearchReport = {
          id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
          topic,
          focusAreas: focusAreas || undefined,
          date: new Date().toISOString(),
          executiveSummary,
          findings,
          viewpoints,
          citations,
          totalSources,
          confidenceScore,
          limitations,
          actionableInsights,
          pdfUrl,
          sessionId,
        }

        const updated = [newReport, ...reports]
        saveReports(updated)
        setActiveReport(newReport)
        setScreen('report')
      } else {
        setErrorMessage(result?.error ?? 'Research failed. Please try again.')
      }
    } catch (err) {
      if (!cancelledRef.current) {
        setErrorMessage(err instanceof Error ? err.message : 'Network error occurred.')
      }
    } finally {
      if (stageTimerRef.current) clearInterval(stageTimerRef.current)
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [reports, saveReports])

  // Cancel research
  const handleCancelResearch = useCallback(() => {
    cancelledRef.current = true
    if (stageTimerRef.current) clearInterval(stageTimerRef.current)
    setIsLoading(false)
    setLoadingStage(0)
    setLoadingTopic('')
    setActiveAgentId(null)
  }, [])

  // Select report from sidebar/grid
  const handleSelectReport = useCallback((report: ResearchReport) => {
    setActiveReport(report)
    setScreen('report')
    setErrorMessage('')
  }, [])

  // Delete report
  const handleDeleteReport = useCallback((id: string) => {
    const updated = reports.filter((r) => r.id !== id)
    saveReports(updated)
    if (activeReport?.id === id) {
      setActiveReport(null)
      setScreen('dashboard')
    }
  }, [reports, saveReports, activeReport])

  // Navigate to dashboard
  const handleNewResearch = useCallback(() => {
    setActiveReport(null)
    setScreen('dashboard')
    setErrorMessage('')
  }, [])

  // Displayed reports (include sample if toggle is on)
  const displayedReports = useSampleData ? [...SAMPLE_REPORTS, ...reports] : reports

  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen bg-background text-foreground flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-12 min-h-[48px] flex items-center justify-between px-4 border-b border-border bg-card">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 rounded-md hover:bg-secondary transition-colors lg:hidden"
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <FiX className="w-4 h-4" /> : <FiMenu className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-1.5 rounded-md hover:bg-secondary transition-colors hidden lg:block"
              aria-label="Toggle sidebar"
            >
              <FiMenu className="w-4 h-4 text-muted-foreground" />
            </button>
            <div className="flex items-center gap-2">
              <FiBookOpen className="w-5 h-5 text-[hsl(36,60%,31%)]" />
              <h1 className="font-serif text-base font-semibold tracking-wide text-foreground">
                Deep Research Assistant
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Agent Activity Indicator */}
            {activeAgentId && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-[hsl(36,60%,31%)]/15 text-[hsl(36,60%,31%)]">
                <span className="w-1.5 h-1.5 rounded-full bg-[hsl(36,60%,31%)] animate-pulse" />
                <span className="text-[10px] font-medium">Agent Active</span>
              </div>
            )}
            {/* Sample Data Toggle */}
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <span className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                Sample Data
              </span>
              <div className="relative">
                <input
                  type="checkbox"
                  checked={useSampleData}
                  onChange={(e) => setUseSampleData(e.target.checked)}
                  className="sr-only"
                />
                <div className={`w-8 h-4 rounded-full transition-colors ${useSampleData ? 'bg-[hsl(36,60%,31%)]' : 'bg-secondary'}`}>
                  <div className={`w-3.5 h-3.5 rounded-full bg-white shadow-sm transition-transform ${useSampleData ? 'translate-x-4' : 'translate-x-0.5'} mt-[1px]`} />
                </div>
              </div>
            </label>
          </div>
        </header>

        {/* Main Layout */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <Sidebar
            reports={displayedReports}
            activeReportId={activeReport?.id ?? null}
            onSelectReport={handleSelectReport}
            onNewResearch={handleNewResearch}
            onDeleteReport={handleDeleteReport}
            sidebarOpen={sidebarOpen}
            onToggleSidebar={() => setSidebarOpen(false)}
          />

          {/* Main Content */}
          {screen === 'dashboard' && (
            <Dashboard
              reports={displayedReports}
              onSelectReport={handleSelectReport}
              onStartResearch={handleStartResearch}
              isLoading={isLoading}
              loadingStage={loadingStage}
              loadingTopic={loadingTopic}
              errorMessage={errorMessage}
              onCancelResearch={handleCancelResearch}
              useSampleData={useSampleData}
            />
          )}

          {screen === 'report' && activeReport && (
            <ReportView
              report={activeReport}
              onBack={handleNewResearch}
              onNewResearch={handleNewResearch}
              activeAgentId={activeAgentId}
              setActiveAgentId={setActiveAgentId}
            />
          )}

          {screen === 'report' && !activeReport && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <FiBookOpen className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                <p className="text-sm text-muted-foreground">No report selected</p>
                <button onClick={handleNewResearch} className="mt-3 text-xs text-[hsl(36,60%,31%)] hover:underline">
                  Start New Research
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  )
}
