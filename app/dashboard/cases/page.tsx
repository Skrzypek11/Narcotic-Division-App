"use client"

import { useState, useEffect } from "react"
import { useSession } from "next-auth/react"
import Link from "next/link"
import {
    Plus, Folder, Eye, ChevronLeft, ChevronRight,
    Search, Filter, Briefcase, Activity, Shield, Terminal
} from "lucide-react"
import { getCases } from "@/app/actions/cases"
import { useTranslation } from "@/lib/i18n"
import { PageHeader } from "@/components/dashboard/PageHeader"

export default function CasesListPage() {
    const { data: session } = useSession()
    const { dict } = useTranslation()
    const [cases, setCases] = useState<any[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const loadData = async () => {
            const data = await getCases()
            setCases(data)
            setLoading(false)
        }
        loadData()
    }, [])

    if (loading) return (
        <div className="flex items-center justify-center h-[60vh]">
            <div className="flex flex-col items-center gap-4">
                <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-primary/60 italic">{dict.cases.list.retrieving}</p>
            </div>
        </div>
    )

    return (
        <div className="animate-fade-in space-y-6 pb-12">
            {/* Command Header */}
            <PageHeader
                title={dict.cases.list.title}
                description={
                    <>
                        <Terminal size={10} className="text-primary" /> CASE_INTEL_HUB :: TOTAL_ACTIVE: {cases.length}
                    </>
                }
                icon={Briefcase}
                breadcrumbs={
                    <>
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary/70">
                            {dict.sidebar.operations}
                        </span>
                        <span className="text-border">/</span>
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-foreground">
                            {dict.cases.list.title}
                        </span>
                    </>
                }
            >
                <div className="flex flex-wrap items-center gap-3">
                    <Link
                        href="/dashboard/cases/create"
                        className="btn-primary"
                    >
                        <Plus size={16} />
                        {dict.cases.list.create}
                    </Link>
                </div>
            </PageHeader>

            {/* Assets Table */}
            <div className="card-container">
                <div className="bg-muted/20 border-b border-border p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                        <Activity size={16} className="text-primary/60" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground">Operational Intelligence Feed</span>
                    </div>

                    <div className="flex items-center gap-3 w-full sm:w-auto">
                        <div className="relative flex-1 sm:w-64">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground/50" size={14} />
                            <input
                                type="text"
                                placeholder="Search Case ID or Title..."
                                className="w-full bg-background border border-border rounded-md pl-9 pr-4 py-2 text-[11px] font-bold text-foreground focus:outline-none focus:border-primary transition-all placeholder:text-muted-foreground/30 uppercase tracking-tight"
                            />
                        </div>
                        <button className="btn-icon">
                            <Filter size={16} />
                        </button>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    {cases.length === 0 ? (
                        <div className="flex flex-col items-center justify-center p-20 text-center space-y-6">
                            <div className="w-24 h-24 bg-muted/20 rounded-full flex items-center justify-center border border-border shadow-inner">
                                <Folder size={40} className="text-primary/10" strokeWidth={1} />
                            </div>
                            <div className="space-y-1">
                                <p className="text-small font-black uppercase tracking-widest text-foreground">{dict.cases.list.no_cases}</p>
                                <p className="text-[10px] text-muted-foreground uppercase tracking-widest leading-relaxed max-w-xs">{dict.cases.list.no_cases_desc || "Initiate a new operational folder to begin tracking assets and evidence."}</p>
                            </div>
                            <Link
                                href="/dashboard/cases/create"
                                className="text-primary hover:text-primary/80 text-small font-black uppercase tracking-widest underline underline-offset-4"
                            >
                                {dict.cases.list.create_first}
                            </Link>
                        </div>
                    ) : (
                        <>
                            {/* Mobile Card View (Visible on small screens) */}
                            <div className="md:hidden space-y-4">
                                {cases.map((c) => {
                                    const statusKey = c.status.toLowerCase().replace(/_/g, '')
                                    return (
                                        <Link key={c.id} href={`/dashboard/cases/${c.id}`} className="block bg-card border border-border rounded-lg p-5 shadow-sm active:scale-[0.98] transition-all">
                                            <div className="flex items-center justify-between mb-3">
                                                <span className="text-mono-data text-primary px-2 py-0.5 bg-primary/10 rounded border border-primary/20 text-[10px] font-black tracking-tight">
                                                    {c.caseId}
                                                </span>
                                                <span className={`status-badge ${c.status === 'CLOSED' ? 'status-badge-approved' :
                                                    c.status === 'SUBMITTED' || c.status === 'PENDING_CLOSURE' ? 'status-badge-pending' :
                                                        c.status === 'RETURNED' ? 'status-badge-rejected' :
                                                            c.status === 'DRAFT' ? 'status-badge-draft' : 'status-badge-info'
                                                    }`}>
                                                    {dict.cases.status[statusKey as keyof typeof dict.cases.status] || c.status.replace(/_/g, ' ')}
                                                </span>
                                            </div>
                                            <div className="mb-4">
                                                <h3 className="text-small font-black uppercase tracking-tight text-foreground leading-tight mb-1">{c.title}</h3>
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <Shield size={12} className="opacity-50" />
                                                    <span className="text-[10px] font-bold uppercase tracking-widest">{c.leadInvestigator?.rpName || 'Unassigned'}</span>
                                                </div>
                                            </div>
                                            <div className="flex items-center justify-between text-[10px] text-muted-foreground/60 font-mono font-bold uppercase tracking-wider border-t border-border/50 pt-3">
                                                <span>Submitted: {c.submittedAt ? new Date(c.submittedAt).toLocaleDateString() : "---"}</span>
                                                <div className="flex items-center gap-1 text-primary">
                                                    View Details <ChevronRight size={12} />
                                                </div>
                                            </div>
                                        </Link>
                                    )
                                })}
                            </div>

                            {/* Desktop Table View (Hidden on small screens) */}
                            <table className="data-table hidden md:table">
                                <thead className="data-table-thead">
                                    <tr>
                                        <th className="data-table-th">{dict.cases.table.case_id}</th>
                                        <th className="data-table-th">{dict.cases.table.title}</th>
                                        <th className="data-table-th">{dict.cases.table.investigator}</th>
                                        <th className="data-table-th">{dict.cases.table.submitted}</th>
                                        <th className="data-table-th">{dict.cases.table.status}</th>
                                        <th className="data-table-th text-right">{dict.cases.table.actions}</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {cases.map((c) => {
                                        const statusKey = c.status.toLowerCase().replace(/_/g, '')
                                        return (
                                            <tr key={c.id} className="data-table-tr group">
                                                <td className="data-table-td">
                                                    <span className="text-mono-data text-primary px-3 py-1 bg-primary/10 rounded border border-primary/20 text-[11px] font-black tracking-tight group-hover:bg-primary/20 transition-all">
                                                        {c.caseId}
                                                    </span>
                                                </td>
                                                <td className="data-table-td">
                                                    <div className="text-small font-black uppercase tracking-tight text-foreground group-hover:text-primary transition-colors">
                                                        {c.title}
                                                    </div>
                                                </td>
                                                <td className="data-table-td">
                                                    <div className="flex items-center gap-2">
                                                        <Shield size={12} className="text-muted-foreground/40" />
                                                        <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground group-hover:text-foreground transition-colors">
                                                            {c.leadInvestigator?.rpName || 'Unassigned'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="data-table-td">
                                                    <span className="text-[10px] font-black font-mono text-muted-foreground group-hover:text-foreground transition-colors">
                                                        {c.submittedAt ? new Date(c.submittedAt).toLocaleDateString() : "---"}
                                                    </span>
                                                </td>
                                                <td className="data-table-td">
                                                    <span className={`status-badge ${c.status === 'CLOSED' ? 'status-badge-approved' :
                                                        c.status === 'SUBMITTED' || c.status === 'PENDING_CLOSURE' ? 'status-badge-pending' :
                                                            c.status === 'RETURNED' ? 'status-badge-rejected' :
                                                                c.status === 'DRAFT' ? 'status-badge-draft' : 'status-badge-info'
                                                        }`}>
                                                        {dict.cases.status[statusKey as keyof typeof dict.cases.status] || c.status.replace(/_/g, ' ')}
                                                    </span>
                                                </td>
                                                <td className="data-table-td text-right">
                                                    <Link
                                                        href={`/dashboard/cases/${c.id}`}
                                                        className="btn-secondary"
                                                    >
                                                        <Eye size={14} />
                                                        {dict.cases.list.view}
                                                    </Link>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>

                            {/* Standardized Pagination */}
                            <div className="bg-muted/10 p-5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4">
                                <div className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground/60">
                                    {dict.cases.list.pagination.showing} <span className="text-foreground">1</span> - <span className="text-foreground">{cases.length}</span> {dict.cases.list.pagination.of} <span className="text-foreground">{cases.length}</span> {dict.cases.list.pagination.records}
                                </div>
                                <div className="flex items-center gap-2">
                                    <button className="btn-icon" disabled>
                                        <ChevronLeft size={16} />
                                    </button>
                                    <button className="w-8 h-8 flex items-center justify-center bg-primary text-primary-foreground rounded text-[11px] font-black shadow-lg shadow-primary/20">
                                        1
                                    </button>
                                    <button className="btn-icon" disabled>
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Version Signature */}
            <footer className="flex items-center justify-end px-2 opacity-30">
                <div className="text-[8px] font-black text-muted-foreground uppercase tracking-[0.3em] flex items-center gap-2">
                    <Terminal size={10} />
                    MDT_CLIENT_STABLE :: v4.3.0-secure-intel
                </div>
            </footer>
        </div>
    )
}
