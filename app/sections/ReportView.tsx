'use client'

import React, { useState, useRef, useCallback } from 'react'
import { FiArrowLeft, FiDownload, FiPlus, FiExternalLink, FiChevronDown, FiChevronUp, FiSend, FiLoader, FiAlertTriangle, FiBookOpen } from 'react-icons/fi'
import { callAIAgent } from '@/lib/aiAgent'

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

interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

interface ReportViewProps {
  report: ResearchReport
  onBack: () => void
  onNewResearch: () => void
  activeAgentId: string | null
  setActiveAgentId: (id: string | null) => void
}

const MANAGER_AGENT_ID = '69a444663cacca93427ba8b1'

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 text-[hsl(35,20%,90%)]">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1 text-[hsl(35,20%,90%)]">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2 text-[hsl(35,20%,90%)]">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm text-[hsl(35,20%,90%)]/80">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm text-[hsl(35,20%,90%)]/80">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed text-[hsl(35,20%,90%)]/80">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold text-[hsl(35,20%,90%)]">{part}</strong> : part
  )
}

function CredibilityBadge({ credibility }: { credibility: string }) {
  const level = (credibility ?? '').toLowerCase()
  if (level.includes('high')) {
    return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)]">High</span>
  }
  if (level.includes('low')) {
    return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[hsl(0,63%,31%)] text-[hsl(0,0%,98%)]">Low</span>
  }
  return <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[hsl(20,18%,15%)] text-[hsl(35,15%,55%)]">Medium</span>
}

export default function ReportView({
  report,
  onBack,
  onNewResearch,
  activeAgentId,
  setActiveAgentId,
}: ReportViewProps) {
  const [expandedFindings, setExpandedFindings] = useState<Record<number, boolean>>({})
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([])
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const citationRefs = useRef<Record<number, HTMLDivElement | null>>({})

  const findings = Array.isArray(report?.findings) ? report.findings : []
  const viewpoints = Array.isArray(report?.viewpoints) ? report.viewpoints : []
  const citations = Array.isArray(report?.citations) ? report.citations : []
  const totalSources = report?.totalSources ?? 0
  const confidenceScore = report?.confidenceScore ?? 0
  const executiveSummary = report?.executiveSummary ?? ''
  const limitations = report?.limitations ?? ''
  const actionableInsights = report?.actionableInsights ?? ''

  const toggleFinding = (idx: number) => {
    setExpandedFindings((prev) => ({ ...prev, [idx]: !prev[idx] }))
  }

  const scrollToCitation = useCallback((num: number) => {
    const ref = citationRefs.current[num]
    if (ref) {
      ref.scrollIntoView({ behavior: 'smooth', block: 'center' })
      ref.classList.add('ring-2', 'ring-[hsl(36,60%,31%)]')
      setTimeout(() => {
        ref.classList.remove('ring-2', 'ring-[hsl(36,60%,31%)]')
      }, 2000)
    }
  }, [])

  const handleChatSend = async () => {
    const msg = chatInput.trim()
    if (!msg || chatLoading) return
    setChatInput('')
    setChatMessages((prev) => [...prev, { role: 'user', content: msg }])
    setChatLoading(true)
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const contextMsg = `Follow-up question about the research report on "${report.topic}": ${msg}`
      const result = await callAIAgent(contextMsg, MANAGER_AGENT_ID, {
        session_id: report.sessionId,
      })
      if (result.success) {
        const text = result?.response?.result?.executive_summary
          ?? result?.response?.result?.text
          ?? result?.response?.message
          ?? 'No response received.'
        setChatMessages((prev) => [...prev, { role: 'assistant', content: text }])
      } else {
        setChatMessages((prev) => [...prev, { role: 'assistant', content: result?.error ?? 'Failed to get response.' }])
      }
    } catch {
      setChatMessages((prev) => [...prev, { role: 'assistant', content: 'Network error occurred.' }])
    } finally {
      setChatLoading(false)
      setActiveAgentId(null)
    }
  }

  const renderContentWithCitations = (text: string) => {
    if (!text) return null
    const parts = text.split(/\[(\d+)\]/g)
    return parts.map((part, i) => {
      if (i % 2 === 1) {
        const num = parseInt(part, 10)
        return (
          <button
            key={i}
            onClick={() => scrollToCitation(num)}
            className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[hsl(36,60%,31%)]/30 text-[hsl(36,60%,31%)] text-[9px] font-bold hover:bg-[hsl(36,60%,31%)]/50 transition-colors cursor-pointer mx-0.5 align-super"
          >
            {num}
          </button>
        )
      }
      return <span key={i}>{formatInline(part)}</span>
    })
  }

  const formatDate = (dateStr: string) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Main Report Content */}
      <div className="flex-1 overflow-y-auto p-6 lg:p-8">
        {/* Action Bar */}
        <div className="flex items-center justify-between mb-6 max-w-3xl">
          <button onClick={onBack} className="flex items-center gap-1.5 text-sm text-[hsl(35,15%,55%)] hover:text-[hsl(35,20%,90%)] transition-colors">
            <FiArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <div className="flex items-center gap-2">
            {report.pdfUrl && (
              <a
                href={report.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)] hover:bg-[hsl(36,60%,36%)] transition-all"
              >
                <FiDownload className="w-3.5 h-3.5" />
                Export PDF
              </a>
            )}
            <button onClick={onNewResearch} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[hsl(20,20%,12%)] text-[hsl(35,20%,90%)] border border-[hsl(20,18%,16%)] hover:border-[hsl(36,60%,31%)]/30 transition-all">
              <FiPlus className="w-3.5 h-3.5" />
              New Research
            </button>
          </div>
        </div>

        {/* Report Header */}
        <div className="max-w-3xl mb-8">
          <h1 className="font-serif text-2xl lg:text-3xl font-semibold text-[hsl(35,20%,90%)] mb-3 leading-tight">
            {report.topic}
          </h1>
          <div className="flex items-center flex-wrap gap-3 text-xs text-[hsl(35,15%,55%)]">
            <span>{formatDate(report.date)}</span>
            <span className="w-1 h-1 rounded-full bg-[hsl(35,15%,55%)]/30" />
            <span className="px-2 py-0.5 rounded-full bg-[hsl(36,60%,31%)]/15 text-[hsl(36,60%,31%)]">
              {totalSources} Sources
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[hsl(36,60%,31%)]/15 text-[hsl(36,60%,31%)]">
              {Math.round(confidenceScore * 100)}% Confidence
            </span>
          </div>
        </div>

        {/* Executive Summary */}
        <div className="max-w-3xl mb-8 p-5 rounded-xl bg-[hsl(20,25%,7%)] border border-[hsl(20,18%,16%)] shadow-lg shadow-black/15">
          <h2 className="font-serif text-base font-semibold text-[hsl(35,20%,90%)] mb-3 flex items-center gap-2">
            <FiBookOpen className="w-4 h-4 text-[hsl(36,60%,31%)]" />
            Executive Summary
          </h2>
          <div className="text-sm leading-[1.65] text-[hsl(35,20%,90%)]/80">
            {renderMarkdown(executiveSummary)}
          </div>
        </div>

        {/* Detailed Findings */}
        {findings.length > 0 && (
          <div className="max-w-3xl mb-8">
            <h2 className="font-serif text-base font-semibold text-[hsl(35,20%,90%)] mb-4">
              Detailed Findings
            </h2>
            <div className="space-y-3">
              {findings.map((finding, idx) => (
                <div key={idx} className="rounded-xl bg-[hsl(20,25%,7%)] border border-[hsl(20,18%,16%)] overflow-hidden">
                  <button
                    onClick={() => toggleFinding(idx)}
                    className="w-full flex items-center justify-between p-4 text-left hover:bg-[hsl(20,18%,15%)]/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-6 h-6 rounded-full bg-[hsl(36,60%,31%)]/20 text-[hsl(36,60%,31%)] flex items-center justify-center text-[10px] font-bold">
                        {idx + 1}
                      </span>
                      <h3 className="text-sm font-medium text-[hsl(35,20%,90%)]">{finding?.theme ?? 'Untitled'}</h3>
                    </div>
                    {expandedFindings[idx] ? (
                      <FiChevronUp className="w-4 h-4 text-[hsl(35,15%,55%)]" />
                    ) : (
                      <FiChevronDown className="w-4 h-4 text-[hsl(35,15%,55%)]" />
                    )}
                  </button>
                  {expandedFindings[idx] && (
                    <div className="px-4 pb-4 border-t border-[hsl(20,18%,16%)]">
                      <div className="pt-3 text-sm leading-[1.65] text-[hsl(35,20%,90%)]/80">
                        {renderContentWithCitations(finding?.content ?? '')}
                      </div>
                      {Array.isArray(finding?.citations) && finding.citations.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {finding.citations.map((cite, ci) => (
                            <span key={ci} className="px-2 py-0.5 rounded text-[10px] bg-[hsl(20,18%,15%)] text-[hsl(35,15%,55%)]">
                              {cite}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Conflicting Viewpoints */}
        {viewpoints.length > 0 && (
          <div className="max-w-3xl mb-8">
            <h2 className="font-serif text-base font-semibold text-[hsl(35,20%,90%)] mb-4 flex items-center gap-2">
              <FiAlertTriangle className="w-4 h-4 text-[hsl(36,60%,31%)]" />
              Conflicting Viewpoints
            </h2>
            <div className="space-y-4">
              {viewpoints.map((vp, idx) => (
                <div key={idx} className="rounded-xl bg-[hsl(20,25%,7%)] border border-[hsl(20,18%,16%)] p-4">
                  <h3 className="text-sm font-semibold text-[hsl(35,20%,90%)] mb-3">{vp?.topic ?? 'Topic'}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3 rounded-lg bg-[hsl(20,20%,12%)] border border-[hsl(20,18%,16%)]">
                      <p className="text-[10px] font-medium text-[hsl(36,60%,31%)] uppercase tracking-wider mb-1.5">Viewpoint A</p>
                      <p className="text-xs leading-relaxed text-[hsl(35,20%,90%)]/80 mb-2">{vp?.viewpoint_a ?? ''}</p>
                      <p className="text-[10px] text-[hsl(35,15%,55%)]">Sources: {vp?.viewpoint_a_sources ?? 'N/A'}</p>
                    </div>
                    <div className="p-3 rounded-lg bg-[hsl(20,20%,12%)] border border-[hsl(20,18%,16%)]">
                      <p className="text-[10px] font-medium text-[hsl(36,60%,31%)] uppercase tracking-wider mb-1.5">Viewpoint B</p>
                      <p className="text-xs leading-relaxed text-[hsl(35,20%,90%)]/80 mb-2">{vp?.viewpoint_b ?? ''}</p>
                      <p className="text-[10px] text-[hsl(35,15%,55%)]">Sources: {vp?.viewpoint_b_sources ?? 'N/A'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actionable Insights */}
        {actionableInsights && (
          <div className="max-w-3xl mb-8 p-5 rounded-xl bg-[hsl(36,60%,31%)]/10 border border-[hsl(36,60%,31%)]/20">
            <h2 className="font-serif text-base font-semibold text-[hsl(36,60%,31%)] mb-3">
              Actionable Insights
            </h2>
            <div className="text-sm leading-[1.65] text-[hsl(35,20%,90%)]/80">
              {renderMarkdown(actionableInsights)}
            </div>
          </div>
        )}

        {/* Limitations */}
        {limitations && (
          <div className="max-w-3xl mb-8 p-4 rounded-xl bg-[hsl(20,18%,15%)]/50 border border-[hsl(20,18%,16%)]">
            <h2 className="text-xs font-medium text-[hsl(35,15%,55%)] uppercase tracking-wider mb-2">Limitations</h2>
            <div className="text-xs leading-relaxed text-[hsl(35,15%,55%)]">
              {renderMarkdown(limitations)}
            </div>
          </div>
        )}
      </div>

      {/* Citations Sidebar + Follow-up Chat */}
      <div className="w-[300px] min-w-[300px] border-l border-[hsl(20,18%,16%)] bg-[hsl(20,28%,6%)] flex flex-col overflow-hidden hidden lg:flex">
        {/* Citations List */}
        <div className="flex-1 overflow-y-auto p-4">
          <h3 className="text-xs font-medium text-[hsl(35,15%,55%)] uppercase tracking-wider mb-3">
            Citations ({citations.length})
          </h3>
          {citations.length === 0 ? (
            <p className="text-xs text-[hsl(35,15%,55%)]/50">No citations available</p>
          ) : (
            <div className="space-y-2.5">
              {citations.map((cite) => (
                <div
                  key={cite?.number ?? Math.random()}
                  ref={(el) => { citationRefs.current[cite?.number ?? 0] = el }}
                  className="p-3 rounded-lg bg-[hsl(20,25%,7%)] border border-[hsl(20,18%,16%)] transition-all duration-300"
                >
                  <div className="flex items-start gap-2 mb-1.5">
                    <span className="w-5 h-5 rounded-full bg-[hsl(36,60%,31%)]/20 text-[hsl(36,60%,31%)] flex items-center justify-center text-[9px] font-bold shrink-0">
                      {cite?.number ?? 0}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[hsl(35,20%,90%)] truncate">{cite?.source_name ?? 'Unknown'}</p>
                      <CredibilityBadge credibility={cite?.credibility ?? ''} />
                    </div>
                  </div>
                  <p className="text-[10px] text-[hsl(35,15%,55%)] leading-relaxed mb-1.5 line-clamp-2">{cite?.description ?? ''}</p>
                  {cite?.url && (
                    <a
                      href={cite.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] text-[hsl(36,60%,31%)] hover:underline"
                    >
                      <FiExternalLink className="w-2.5 h-2.5" />
                      View Source
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Follow-up Chat */}
        <div className="border-t border-[hsl(20,18%,12%)]">
          <button
            onClick={() => setChatOpen(!chatOpen)}
            className="w-full flex items-center justify-between p-3 text-xs font-medium text-[hsl(35,15%,55%)] hover:text-[hsl(35,20%,90%)] transition-colors"
          >
            <span>Follow-up Questions</span>
            {chatOpen ? <FiChevronDown className="w-3.5 h-3.5" /> : <FiChevronUp className="w-3.5 h-3.5" />}
          </button>
          {chatOpen && (
            <div className="px-3 pb-3">
              <div className="h-40 overflow-y-auto mb-2 space-y-2">
                {chatMessages.length === 0 && (
                  <p className="text-[10px] text-[hsl(35,15%,55%)]/50 text-center py-4">Ask a follow-up question about this report</p>
                )}
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-2 rounded-lg text-[11px] leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-[hsl(36,60%,31%)]/15 text-[hsl(35,20%,90%)] ml-4'
                        : 'bg-[hsl(20,25%,7%)] text-[hsl(35,20%,90%)]/80 mr-4'
                    }`}
                  >
                    {msg.content}
                  </div>
                ))}
                {chatLoading && (
                  <div className="flex items-center gap-1.5 p-2 text-[10px] text-[hsl(35,15%,55%)]">
                    <FiLoader className="w-3 h-3 animate-spin" />
                    Thinking...
                  </div>
                )}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleChatSend() }}
                  placeholder="Ask a question..."
                  className="flex-1 px-2.5 py-1.5 rounded-md text-[11px] bg-[hsl(20,20%,12%)] border border-[hsl(20,18%,16%)] text-[hsl(35,20%,90%)] placeholder-[hsl(35,15%,55%)]/50 focus:outline-none focus:ring-1 focus:ring-[hsl(36,60%,31%)]"
                />
                <button
                  onClick={handleChatSend}
                  disabled={chatLoading || !chatInput.trim()}
                  className="p-1.5 rounded-md bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)] hover:bg-[hsl(36,60%,36%)] disabled:opacity-40 transition-all"
                >
                  <FiSend className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
