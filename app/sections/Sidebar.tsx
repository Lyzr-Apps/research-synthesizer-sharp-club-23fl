'use client'

import React, { useState, useMemo } from 'react'
import { FiSearch, FiFileText, FiX, FiBookOpen, FiPlus } from 'react-icons/fi'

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

interface SidebarProps {
  reports: ResearchReport[]
  activeReportId: string | null
  onSelectReport: (report: ResearchReport) => void
  onNewResearch: () => void
  onDeleteReport: (id: string) => void
  sidebarOpen: boolean
  onToggleSidebar: () => void
}

export default function Sidebar({
  reports,
  activeReportId,
  onSelectReport,
  onNewResearch,
  onDeleteReport,
  sidebarOpen,
  onToggleSidebar,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('')

  const filteredReports = useMemo(() => {
    if (!searchQuery.trim()) return reports
    const q = searchQuery.toLowerCase()
    return reports.filter(
      (r) =>
        r.topic.toLowerCase().includes(q) ||
        (r.executiveSummary ?? '').toLowerCase().includes(q)
    )
  }, [reports, searchQuery])

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return dateStr
    }
  }

  if (!sidebarOpen) return null

  return (
    <aside className="w-[280px] min-w-[280px] h-screen bg-[hsl(20,28%,6%)] border-r border-[hsl(20,18%,12%)] flex flex-col">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-[hsl(20,18%,12%)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FiBookOpen className="w-5 h-5 text-[hsl(36,60%,31%)]" />
            <h2 className="font-serif text-sm font-semibold tracking-wide text-[hsl(35,20%,90%)]">Research History</h2>
          </div>
          <button
            onClick={onToggleSidebar}
            className="p-1 rounded hover:bg-[hsl(20,18%,12%)] transition-colors"
            aria-label="Close sidebar"
          >
            <FiX className="w-4 h-4 text-[hsl(35,15%,55%)]" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <FiSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[hsl(35,15%,55%)]" />
          <input
            type="text"
            placeholder="Search reports..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-xs rounded-md bg-[hsl(20,20%,12%)] border border-[hsl(20,18%,16%)] text-[hsl(35,20%,90%)] placeholder-[hsl(35,15%,55%)] focus:outline-none focus:ring-1 focus:ring-[hsl(36,60%,31%)] transition-colors"
          />
        </div>
      </div>

      {/* New Research Button */}
      <div className="px-4 py-3">
        <button
          onClick={onNewResearch}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-md bg-[hsl(36,60%,31%)] text-[hsl(35,20%,95%)] text-xs font-medium hover:bg-[hsl(36,60%,36%)] transition-all duration-200 hover:shadow-lg hover:shadow-[hsl(36,60%,31%)]/20"
        >
          <FiPlus className="w-3.5 h-3.5" />
          New Research
        </button>
      </div>

      {/* Reports List */}
      <div className="flex-1 overflow-y-auto px-2 pb-4">
        {filteredReports.length === 0 ? (
          <div className="text-center py-8 px-4">
            <FiFileText className="w-8 h-8 mx-auto mb-2 text-[hsl(35,15%,55%)]/40" />
            <p className="text-xs text-[hsl(35,15%,55%)]">
              {searchQuery ? 'No matching reports found' : 'No research reports yet'}
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredReports.map((report) => (
              <button
                key={report.id}
                onClick={() => onSelectReport(report)}
                className={`w-full text-left p-3 rounded-md transition-all duration-200 group relative ${
                  activeReportId === report.id
                    ? 'bg-[hsl(20,18%,15%)] border border-[hsl(36,60%,31%)]/30'
                    : 'hover:bg-[hsl(20,18%,12%)] border border-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <h3 className="text-xs font-medium text-[hsl(35,20%,90%)] truncate leading-relaxed">
                      {report.topic}
                    </h3>
                    <p className="text-[10px] text-[hsl(35,15%,55%)] mt-1">
                      {formatDate(report.date)}
                    </p>
                    <p className="text-[10px] text-[hsl(35,15%,55%)] mt-0.5 truncate">
                      {report.totalSources} sources | {Math.round((report.confidenceScore ?? 0) * 100)}% confidence
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onDeleteReport(report.id)
                    }}
                    className="p-1 rounded opacity-0 group-hover:opacity-100 hover:bg-[hsl(0,63%,31%)]/20 transition-all"
                    aria-label="Delete report"
                  >
                    <FiX className="w-3 h-3 text-[hsl(0,63%,31%)]" />
                  </button>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Agent Info */}
      <div className="p-3 border-t border-[hsl(20,18%,12%)]">
        <p className="text-[10px] text-[hsl(35,15%,55%)] font-medium mb-1.5 uppercase tracking-wider">Powered by</p>
        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[hsl(36,60%,31%)]" />
            <span className="text-[10px] text-[hsl(35,15%,55%)]">Research Coordinator</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[hsl(20,18%,15%)]" />
            <span className="text-[10px] text-[hsl(35,15%,55%)]">Web Discovery Agent</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[hsl(20,18%,15%)]" />
            <span className="text-[10px] text-[hsl(35,15%,55%)]">Source Analysis Agent</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[hsl(20,18%,15%)]" />
            <span className="text-[10px] text-[hsl(35,15%,55%)]">Report Synthesis Agent</span>
          </div>
        </div>
      </div>
    </aside>
  )
}
