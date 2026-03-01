'use client'

import React, { useState } from 'react'
import { FiSearch, FiFileText, FiSend, FiLoader, FiBookOpen, FiAlertTriangle, FiCheckCircle } from 'react-icons/fi'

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

interface DashboardProps {
  reports: ResearchReport[]
  onSelectReport: (report: ResearchReport) => void
  onStartResearch: (topic: string, focusAreas: string) => void
  isLoading: boolean
  loadingStage: number
  loadingTopic: string
  errorMessage: string
  onCancelResearch: () => void
  useSampleData: boolean
}

const SAMPLE_SUGGESTIONS = [
  'The impact of artificial intelligence on healthcare diagnostics',
  'Renewable energy storage solutions: Current state and future prospects',
  'The psychology of remote work productivity',
  'Blockchain technology in supply chain management',
  'The future of quantum computing in cryptography',
]

const STAGES = [
  { label: 'Discovering Sources...', icon: FiSearch },
  { label: 'Analyzing Credibility...', icon: FiCheckCircle },
  { label: 'Synthesizing Report...', icon: FiFileText },
]

export default function Dashboard({
  reports,
  onSelectReport,
  onStartResearch,
  isLoading,
  loadingStage,
  loadingTopic,
  errorMessage,
  onCancelResearch,
  useSampleData,
}: DashboardProps) {
  const [topic, setTopic] = useState('')
  const [focusAreas, setFocusAreas] = useState('')

  const handleSubmit = () => {
    const trimmed = topic.trim()
    if (!trimmed) return
    onStartResearch(trimmed, focusAreas.trim())
  }

  const handleSuggestionClick = (suggestion: string) => {
    setTopic(suggestion)
  }

  // Loading / Progress Screen
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-md w-full text-center">
          <div className="mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[hsl(36,60%,31%)]/20 flex items-center justify-center">
              <FiLoader className="w-8 h-8 text-[hsl(36,60%,31%)] animate-spin" />
            </div>
            <h2 className="font-serif text-xl font-semibold text-[hsl(35,20%,90%)] mb-2">
              Researching...
            </h2>
            <p className="text-sm text-[hsl(35,15%,55%)] leading-relaxed">
              {loadingTopic}
            </p>
          </div>

          {/* Progress Stages */}
          <div className="space-y-3 mb-8">
            {STAGES.map((stage, idx) => {
              const StageIcon = stage.icon
              const isActive = idx === loadingStage
              const isComplete = idx < loadingStage
              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-500 ${
                    isActive
                      ? 'bg-[hsl(36,60%,31%)]/15 border border-[hsl(36,60%,31%)]/30'
                      : isComplete
                        ? 'bg-[hsl(20,25%,7%)] border border-[hsl(20,18%,16%)] opacity-60'
                        : 'bg-[hsl(20,25%,7%)] border border-[hsl(20,18%,16%)] opacity-30'
                  }`}
                >
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    isActive ? 'bg-[hsl(36,60%,31%)]' : isComplete ? 'bg-[hsl(36,60%,31%)]/50' : 'bg-[hsl(20,18%,15%)]'
                  }`}>
                    {isActive ? (
                      <FiLoader className="w-4 h-4 text-[hsl(35,20%,95%)] animate-spin" />
                    ) : isComplete ? (
                      <FiCheckCircle className="w-4 h-4 text-[hsl(35,20%,95%)]" />
                    ) : (
                      <StageIcon className="w-4 h-4 text-[hsl(35,15%,55%)]" />
                    )}
                  </div>
                  <span className={`text-sm font-medium ${
                    isActive ? 'text-[hsl(35,20%,90%)]' : 'text-[hsl(35,15%,55%)]'
                  }`}>
                    {stage.label}
                  </span>
                </div>
              )
            })}
          </div>

          <button
            onClick={onCancelResearch}
            className="text-sm text-[hsl(35,15%,55%)] hover:text-[hsl(0,63%,31%)] transition-colors underline underline-offset-2"
          >
            Cancel Research
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8">
      {/* Error Message */}
      {errorMessage && (
        <div className="max-w-2xl mx-auto mb-6 p-4 rounded-lg bg-[hsl(0,63%,31%)]/15 border border-[hsl(0,63%,31%)]/30 flex items-start gap-3">
          <FiAlertTriangle className="w-5 h-5 text-[hsl(0,63%,31%)] shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-[hsl(35,20%,90%)] font-medium">Research Failed</p>
            <p className="text-xs text-[hsl(35,15%,55%)] mt-1">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* New Research Card */}
      <div className="max-w-2xl mx-auto mb-10">
        <div className="rounded-xl bg-[hsl(20,25%,7%)] border border-[hsl(20,18%,16%)] shadow-xl shadow-black/20 p-6 lg:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-lg bg-[hsl(36,60%,31%)]/20 flex items-center justify-center">
              <FiBookOpen className="w-5 h-5 text-[hsl(36,60%,31%)]" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold text-[hsl(35,20%,90%)]">
                New Research
              </h2>
              <p className="text-xs text-[hsl(35,15%,55%)]">
                Enter a topic to generate a comprehensive research report
              </p>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[hsl(35,15%,55%)] mb-1.5 uppercase tracking-wider">
                Research Topic *
              </label>
              <input
                type="text"
                value={useSampleData && !topic ? SAMPLE_SUGGESTIONS[0] : topic}
                onChange={(e) => setTopic(e.target.value)}
                onFocus={() => { if (useSampleData && !topic) setTopic(SAMPLE_SUGGESTIONS[0]) }}
                placeholder="Enter research topic..."
                className="w-full px-4 py-3 rounded-lg bg-[hsl(20,20%,12%)] border border-[hsl(20,18%,16%)] text-sm text-[hsl(35,20%,90%)] placeholder-[hsl(35,15%,55%)]/50 focus:outline-none focus:ring-2 focus:ring-[hsl(36,60%,31%)]/50 focus:border-[hsl(36,60%,31%)]/50 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[hsl(35,15%,55%)] mb-1.5 uppercase tracking-wider">
                Focus Areas (Optional)
              </label>
              <textarea
                value={useSampleData && !focusAreas ? 'Economic implications, ethical considerations, recent breakthroughs in 2024' : focusAreas}
                onChange={(e) => setFocusAreas(e.target.value)}
                onFocus={() => { if (useSampleData && !focusAreas) setFocusAreas('Economic implications, ethical considerations, recent breakthroughs in 2024') }}
                placeholder="Specific angles or questions..."
                rows={3}
                className="w-full px-4 py-3 rounded-lg bg-[hsl(20,20%,12%)] border border-[hsl(20,18%,16%)] text-sm text-[hsl(35,20%,90%)] placeholder-[hsl(35,15%,55%)]/50 focus:outline-none focus:ring-2 focus:ring-[hsl(36,60%,31%)]/50 focus:border-[hsl(36,60%,31%)]/50 transition-all resize-none"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={!(useSampleData ? (topic || SAMPLE_SUGGESTIONS[0]) : topic.trim())}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)] text-sm font-medium hover:bg-[hsl(36,60%,36%)] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 hover:shadow-lg hover:shadow-[hsl(36,60%,31%)]/25"
            >
              <FiSend className="w-4 h-4" />
              Generate Research Report
            </button>
          </div>
        </div>
      </div>

      {/* Suggestions */}
      {reports.length === 0 && !useSampleData && (
        <div className="max-w-2xl mx-auto mb-10">
          <h3 className="text-xs font-medium text-[hsl(35,15%,55%)] uppercase tracking-wider mb-3">
            Suggested Topics
          </h3>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_SUGGESTIONS.map((suggestion, idx) => (
              <button
                key={idx}
                onClick={() => handleSuggestionClick(suggestion)}
                className="px-3 py-1.5 rounded-full text-xs text-[hsl(35,15%,55%)] bg-[hsl(20,20%,12%)] border border-[hsl(20,18%,16%)] hover:border-[hsl(36,60%,31%)]/40 hover:text-[hsl(35,20%,90%)] transition-all duration-200"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recent Reports Grid */}
      {reports.length > 0 && (
        <div className="max-w-4xl mx-auto">
          <h3 className="text-xs font-medium text-[hsl(35,15%,55%)] uppercase tracking-wider mb-4">
            Recent Reports
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reports.slice(0, 6).map((report) => (
              <button
                key={report.id}
                onClick={() => onSelectReport(report)}
                className="text-left p-4 rounded-xl bg-[hsl(20,25%,7%)] border border-[hsl(20,18%,16%)] hover:border-[hsl(36,60%,31%)]/30 hover:shadow-lg hover:shadow-black/20 transition-all duration-200 group"
              >
                <h4 className="font-serif text-sm font-semibold text-[hsl(35,20%,90%)] mb-1.5 group-hover:text-[hsl(36,60%,31%)] transition-colors truncate">
                  {report.topic}
                </h4>
                <p className="text-xs text-[hsl(35,15%,55%)] line-clamp-2 mb-3 leading-relaxed">
                  {(report.executiveSummary ?? '').substring(0, 120)}...
                </p>
                <div className="flex items-center gap-3 text-[10px] text-[hsl(35,15%,55%)]">
                  <span>{report.totalSources ?? 0} sources</span>
                  <span className="w-1 h-1 rounded-full bg-[hsl(35,15%,55%)]/30" />
                  <span>{Math.round((report.confidenceScore ?? 0) * 100)}% confidence</span>
                  <span className="w-1 h-1 rounded-full bg-[hsl(35,15%,55%)]/30" />
                  <span>{new Date(report.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Sample Data Indication */}
      {useSampleData && reports.length === 0 && (
        <div className="max-w-2xl mx-auto">
          <div className="p-4 rounded-lg bg-[hsl(36,60%,31%)]/10 border border-[hsl(36,60%,31%)]/20 text-center">
            <p className="text-xs text-[hsl(36,60%,31%)]">
              Sample data mode is ON. The form above is pre-filled with an example topic. Click &quot;Generate Research Report&quot; to try it out.
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
