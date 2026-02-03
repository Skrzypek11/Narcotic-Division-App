"use client"

import { useState, useEffect, useCallback } from "react"
import { createPortal } from "react-dom"
import { useSession } from "next-auth/react"
import { useTranslation } from "@/lib/i18n"
import { getAnnouncements, markAsRead, createAnnouncement, updateAnnouncement, deleteAnnouncement, getReadReceipts } from "@/app/actions/announcements"
import {
    Bell, Plus, Shield, Clock, CheckCircle2,
    AlertTriangle, Info, Zap, X, Send,
    Eye, User, Check, Trash2, Users, Edit2
} from "lucide-react"

import { PageHeader } from "@/components/dashboard/PageHeader"
import RichTextEditor from "@/components/shared/RichTextEditor"

// Helper to strip HTML tags for preview
const stripHtml = (html: string) => {
    const tmp = document.createElement("div")
    tmp.innerHTML = html
    return tmp.textContent || tmp.innerText || ""
}

export default function AnnouncementsPage() {
    const { data: session } = useSession()
    const { dict } = useTranslation()
    const [announcements, setAnnouncements] = useState<any[]>([])
    const [filter, setFilter] = useState('all') // all, unread, read
    const [selectedAnnouncement, setSelectedAnnouncement] = useState<any>(null)
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [editData, setEditData] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [readers, setReaders] = useState<any[]>([])
    const [loadingReaders, setLoadingReaders] = useState(false)
    const [showReadersList, setShowReadersList] = useState(false)

    const fetchAnnouncements = useCallback(async () => {
        setLoading(true)
        const data = await getAnnouncements()
        setAnnouncements(data)
        setLoading(false)
    }, [])

    useEffect(() => {
        fetchAnnouncements()
    }, [fetchAnnouncements])

    const handleMarkAsRead = async (id: string) => {
        const res = await markAsRead(id)
        if (res.success) {
            fetchAnnouncements()
            if (selectedAnnouncement?.id === id) {
                setSelectedAnnouncement({ ...selectedAnnouncement, isRead: true })
            }
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm(dict.announcements?.delete_confirm || "Are you sure?")) return

        const res = await deleteAnnouncement(id)
        if (res.success) {
            setSelectedAnnouncement(null)
            fetchAnnouncements()
        } else {
            alert(res.error)
        }
    }

    const handleFetchReaders = async (id: string) => {
        setLoadingReaders(true)
        const data = await getReadReceipts(id)
        setReaders(data)
        setLoadingReaders(false)
    }

    const filteredAnnouncements = announcements.filter(a => {
        if (filter === 'unread') return !a.isRead
        if (filter === 'read') return a.isRead
        return true
    })

    const getPriorityStyles = (priority: string) => {
        switch (priority) {
            case 'critical': return { bg: 'bg-destructive/10', border: 'border-destructive/30', text: 'text-destructive', icon: AlertTriangle }
            case 'high': return { bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-500', icon: Zap }
            default: return { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', icon: Info }
        }
    }

    const isAdmin = (session?.user?.accessLevel || 0) >= 90 || session?.user?.isRoot

    return (
        <>
            <div className="animate-fade-in space-y-6 pb-20">
                {/* Header */}
                <PageHeader
                    title={dict.announcements.title}
                    description={dict.announcements.subtitle}
                    icon={Bell}
                    breadcrumbs={
                        <>
                            <span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary/70">
                                DASHBOARD
                            </span>
                            <span className="text-border">/</span>
                            <span className="text-[10px] uppercase tracking-[0.2em] font-black text-foreground">
                                {dict.announcements.title}
                            </span>
                        </>
                    }
                >
                    {isAdmin && (
                        <button
                            onClick={() => setIsCreateModalOpen(true)}
                            className="btn-primary"
                        >
                            <Plus size={16} />
                            {dict.announcements.create}
                        </button>
                    )}
                </PageHeader>


                {/* Integrated Control Bar with Counts */}
                <div className="card-container p-1 bg-muted/10">
                    <div className="flex items-center gap-1">
                        {[
                            { key: 'all', label: dict.announcements.filter.all, count: announcements.length },
                            { key: 'unread', label: dict.announcements.filter.unread, count: announcements.filter(a => !a.isRead).length },
                            { key: 'read', label: dict.announcements.filter.read, count: announcements.filter(a => a.isRead).length }
                        ].map((f) => (
                            <button
                                key={f.key}
                                onClick={() => setFilter(f.key)}
                                className={`flex-1 px-6 py-3.5 text-[11px] font-black uppercase tracking-widest rounded transition-all relative overflow-hidden group ${filter === f.key
                                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                                    }`}
                            >
                                <span className="relative z-10 flex items-center justify-center gap-2">
                                    {f.label}
                                    <span className={`px-2 py-0.5 rounded text-[10px] font-black ${filter === f.key
                                        ? 'bg-primary-foreground/20 text-primary-foreground'
                                        : 'bg-muted text-muted-foreground'
                                        }`}>
                                        {f.count}
                                    </span>
                                </span>
                                {filter === f.key && (
                                    <div className="absolute inset-0 bg-gradient-to-r from-primary/0 via-primary/10 to-primary/0 animate-pulse"></div>
                                )}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Enhanced Announcements List */}
                <div className="grid grid-cols-1 gap-3">
                    {loading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                            <div key={i} className="h-28 bg-card/50 border border-border/50 rounded animate-pulse" />
                        ))
                    ) : filteredAnnouncements.length > 0 ? (
                        filteredAnnouncements.map((a) => {
                            const styles = getPriorityStyles(a.priority)
                            const Icon = styles.icon
                            return (
                                <div
                                    key={a.id}
                                    onClick={() => setSelectedAnnouncement(a)}
                                    className={`card-container group cursor-pointer transition-all duration-300 overflow-hidden relative
                                        ${!a.isRead ? 'border-l-4 border-l-primary bg-primary/5 hover:bg-primary/10' : 'hover:border-primary/30'}
                                        ${a.isPinned ? 'ring-1 ring-primary/20' : ''}
                                    `}
                                >
                                    {/* Unread Indicator Dot */}
                                    {!a.isRead && (
                                        <div className="absolute top-4 right-4 z-20">
                                            <div className="relative">
                                                <div className="w-2.5 h-2.5 bg-primary rounded-full animate-pulse"></div>
                                                <div className="absolute inset-0 w-2.5 h-2.5 bg-primary rounded-full animate-ping opacity-75"></div>
                                            </div>
                                        </div>
                                    )}

                                    <div className="p-5 space-y-3">
                                        {/* Header: Title + Badges */}
                                        <div className="flex items-start justify-between gap-4">
                                            <div className="flex-1 space-y-2">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h3 className={`text-base font-black uppercase tracking-tight leading-none italic transition-colors
                                                        ${!a.isRead ? 'text-foreground' : 'text-foreground/60'}
                                                        group-hover:text-primary
                                                    `}>
                                                        {a.title}
                                                    </h3>
                                                    {a.isPinned && (
                                                        <span className="flex items-center gap-1 px-2 py-0.5 bg-primary/10 border border-primary/20 text-primary text-[8px] font-black uppercase tracking-widest rounded-full">
                                                            <Zap size={9} /> {dict.announcements.status.pinned_badge}
                                                        </span>
                                                    )}
                                                </div>
                                                <p className={`text-[11px] font-medium tracking-wide line-clamp-2 transition-colors
                                                    ${!a.isRead ? 'text-muted-foreground' : 'text-muted-foreground/60'}
                                                `}>
                                                    {stripHtml(a.body)}
                                                </p>
                                            </div>

                                            {/* Priority Icon Badge */}
                                            <div className={`shrink-0 w-10 h-10 rounded flex items-center justify-center ${styles.bg} ${styles.text} border ${styles.border} shadow-inner`}>
                                                <Icon size={20} />
                                            </div>
                                        </div>

                                        {/* Footer: Date, Author, Status */}
                                        <div className="flex items-center justify-between gap-4 pt-2 border-t border-border/30">
                                            <div className="flex items-center gap-4 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/70">
                                                {/* Date */}
                                                <span className="flex items-center gap-1.5">
                                                    <Clock size={10} className="opacity-60" />
                                                    {new Date(a.createdAt).toLocaleDateString(undefined, {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        hour: '2-digit',
                                                        minute: '2-digit'
                                                    })}
                                                </span>

                                                {/* Author */}
                                                <span className="flex items-center gap-1.5">
                                                    <User size={10} className="opacity-60" />
                                                    {a.author.rpName}
                                                </span>
                                            </div>

                                            {/* Priority + Status Badge */}
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2 py-0.5 border text-[8px] font-black uppercase tracking-widest rounded-full ${styles.bg} ${styles.border} ${styles.text}`}>
                                                    {dict.announcements.priority[a.priority as keyof typeof dict.announcements.priority]}
                                                </span>
                                                <span className={`flex items-center gap-1 text-[9px] font-black uppercase ${a.isRead ? 'text-green-500/70' : 'text-primary'}`}>
                                                    {a.isRead ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Hover Gradient Effect */}
                                    <div className="absolute top-0 right-0 h-full w-32 bg-gradient-to-l from-primary/5 to-transparent translate-x-full group-hover:translate-x-0 transition-transform duration-500 ease-out pointer-events-none"></div>
                                </div>
                            )
                        })
                    ) : (
                        <div className="p-24 text-center border border-dashed border-border rounded-lg bg-card/20 flex flex-col items-center gap-4 opacity-40">
                            <Bell size={48} className="text-muted-foreground" />
                            <p className="text-[11px] text-muted-foreground font-black uppercase tracking-[0.4em] italic">{dict.announcements.no_announcements}</p>
                        </div>
                    )}
                </div>
            </div>

            {/* View Modal */}
            {selectedAnnouncement && typeof window !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setSelectedAnnouncement(null)} />
                    <div className="relative w-full max-w-4xl bg-[#0D0F0F] border border-border/50 rounded-lg shadow-[0_32px_128px_rgba(0,0,0,0.9)] overflow-hidden flex flex-col max-h-[92vh]">
                        {/* Compact Header */}
                        <div className="px-6 py-3 border-b border-border/20 flex items-center justify-between bg-card/20">
                            <div className="flex items-center gap-2">
                                {selectedAnnouncement.isPinned && (
                                    <span className="flex items-center gap-1 px-2 py-0.5 bg-primary/10 border border-primary/20 text-primary text-[8px] font-black uppercase tracking-widest rounded-full">
                                        <Zap size={9} /> {dict.announcements.status.pinned_badge}
                                    </span>
                                )}
                                <span className={`px-2 py-0.5 border text-[8px] font-black uppercase tracking-widest rounded-full ${getPriorityStyles(selectedAnnouncement.priority).bg} ${getPriorityStyles(selectedAnnouncement.priority).border} ${getPriorityStyles(selectedAnnouncement.priority).text}`}>
                                    {dict.announcements.priority?.[selectedAnnouncement.priority as keyof typeof dict.announcements.priority]?.toUpperCase() || selectedAnnouncement.priority.toUpperCase()}
                                </span>
                            </div>
                            <button onClick={() => setSelectedAnnouncement(null)} className="p-1.5 hover:bg-white/5 rounded-full transition-colors text-muted-foreground hover:text-white">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Main Content - Focused on announcement body */}
                        <div className="flex-1 overflow-y-auto p-8 custom-scrollbar space-y-6">
                            {/* Title */}
                            <h1 className="text-3xl font-black uppercase italic tracking-tight text-foreground leading-tight">{selectedAnnouncement.title}</h1>

                            {/* Metadata Bar */}
                            <div className="flex items-center gap-4 text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60 pb-4 border-b border-border/10">
                                <span className="flex items-center gap-1.5">
                                    <User size={11} className="text-primary/50" />
                                    {selectedAnnouncement.author.rpName}
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <Clock size={11} className="text-primary/50" />
                                    {new Date(selectedAnnouncement.createdAt).toLocaleString()}
                                </span>
                                {selectedAnnouncement.updatedAt && new Date(selectedAnnouncement.updatedAt).getTime() !== new Date(selectedAnnouncement.createdAt).getTime() && (
                                    <span className="flex items-center gap-1.5 text-amber-500/70">
                                        <Edit2 size={11} />
                                        {dict.announcements.modified}
                                    </span>
                                )}
                                <button
                                    className="flex items-center gap-1.5 cursor-pointer ml-auto hover:text-primary transition-colors"
                                    onClick={() => {
                                        handleFetchReaders(selectedAnnouncement.id)
                                        setShowReadersList(true)
                                    }}
                                >
                                    <Eye size={11} className="text-primary/50" />
                                    {selectedAnnouncement._count.readBy} {dict.announcements?.read_tracking?.title?.split(" ")[0] || "READS"}
                                </button>
                            </div>

                            {/* Announcement Body - Main Focus */}
                            <style dangerouslySetInnerHTML={{
                                __html: `
                                .announcement-content ul {
                                    list-style-type: disc !important;
                                    padding-left: 1.5rem !important;
                                    margin: 0.5rem 0 !important;
                                }
                                .announcement-content ol {
                                    list-style-type: decimal !important;
                                    padding-left: 1.5rem !important;
                                    margin: 0.5rem 0 !important;
                                }
                                .announcement-content li {
                                    margin: 0.25rem 0 !important;
                                    display: list-item !important;
                                }
                                .announcement-content blockquote {
                                    border-left: 3px solid hsl(var(--primary)) !important;
                                    padding-left: 1rem !important;
                                    margin: 0.5rem 0 !important;
                                    font-style: italic !important;
                                    opacity: 0.8 !important;
                                }
                                .announcement-content h1 {
                                    font-size: 1.5rem !important;
                                    font-weight: 900 !important;
                                    margin: 1rem 0 0.5rem !important;
                                }
                                .announcement-content h2 {
                                    font-size: 1.25rem !important;
                                    font-weight: 800 !important;
                                    margin: 0.75rem 0 0.5rem !important;
                                }
                                .announcement-content p {
                                    margin: 0.5rem 0 !important;
                                }
                            `}} />
                            <div className="announcement-content prose prose-sm dark:prose-invert max-w-none text-foreground/95 leading-relaxed selection:bg-primary selection:text-white" dangerouslySetInnerHTML={{ __html: selectedAnnouncement.body }} />
                        </div>

                        {/* Compact Footer with Actions */}
                        <div className="px-6 py-3 bg-card/30 border-t border-border/20 flex items-center justify-between gap-3">
                            {isAdmin && (
                                <button
                                    onClick={() => handleDelete(selectedAnnouncement.id)}
                                    className="flex items-center gap-1.5 px-3 py-2 text-red-500 hover:bg-red-500/10 rounded text-[10px] font-black uppercase tracking-wider transition-colors border border-transparent hover:border-red-500/30 ml-0"
                                >
                                    <Trash2 size={13} />
                                    {dict.announcements?.delete || "Delete"}
                                </button>
                            )}

                            {/* Edit Button (center) */}
                            {isAdmin && (
                                <button
                                    onClick={() => {
                                        setEditData(selectedAnnouncement)
                                        setIsCreateModalOpen(true)
                                        setSelectedAnnouncement(null)
                                    }}
                                    className="flex items-center gap-1.5 px-3 py-2 text-primary hover:bg-primary/10 rounded text-[10px] font-black uppercase tracking-wider transition-colors border border-transparent hover:border-primary/30"
                                >
                                    <Edit2 size={13} />
                                    {dict.announcements.edit_announcement}
                                </button>
                            )}

                            {!selectedAnnouncement.isRead ? (
                                <button
                                    onClick={() => handleMarkAsRead(selectedAnnouncement.id)}
                                    className={`flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/30 text-primary hover:bg-primary/20 text-[10px] font-black uppercase tracking-wider rounded transition-all active:scale-95 ${!isAdmin ? 'ml-auto' : ''}`}
                                >
                                    <Check size={14} />
                                    {dict.common.confirm}
                                </button>
                            ) : (
                                <div className={`flex items-center gap-1.5 text-green-500 text-[10px] font-black uppercase tracking-wider bg-green-500/5 px-4 py-2 rounded border border-green-500/20 ${!isAdmin ? 'ml-auto' : ''}`}>
                                    <CheckCircle2 size={14} />
                                    {dict.announcements.status.read}
                                </div>
                            )}
                        </div>
                    </div>
                </div>, document.body
            )}

            {/* Readers List Modal */}
            {showReadersList && typeof window !== 'undefined' && createPortal(
                <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4 animate-in fade-in duration-200">
                    <div className="absolute inset-0 bg-black/70 backdrop-blur-md" onClick={() => setShowReadersList(false)} />
                    <div className="relative w-full max-w-md bg-[#0D0F0F] border border-border/50 rounded-lg shadow-[0_32px_128px_rgba(0,0,0,0.9)] overflow-hidden">
                        {/* Header */}
                        <div className="px-5 py-3 border-b border-border/20 flex items-center justify-between bg-card/20">
                            <h3 className="text-[11px] font-black uppercase tracking-widest text-foreground">
                                {dict.announcements?.read_tracking?.read_by || "Przeczytane przez"}
                            </h3>
                            <button onClick={() => setShowReadersList(false)} className="p-1.5 hover:bg-white/5 rounded-full transition-colors text-muted-foreground hover:text-white">
                                <X size={16} />
                            </button>
                        </div>

                        {/* Readers List */}
                        <div className="p-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
                            {loadingReaders ? (
                                <div className="text-center py-8 text-muted-foreground text-[11px] font-bold uppercase tracking-wider animate-pulse">
                                    {dict.announcements?.read_tracking?.loading || "Ładowanie..."}
                                </div>
                            ) : readers.length > 0 ? (
                                <div className="space-y-2">
                                    {readers.map((r: any) => (
                                        <div key={r.userId} className="flex items-center justify-between p-3 bg-card/30 border border-border/20 rounded hover:border-primary/30 transition-colors">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
                                                    <User size={14} className="text-primary" />
                                                </div>
                                                <div>
                                                    <div className="text-[11px] font-black uppercase tracking-tight text-foreground">{r.user.rpName}</div>
                                                    <div className="text-[9px] font-bold uppercase tracking-wider text-primary/60">{r.user.rank?.name || "N/A"}</div>
                                                </div>
                                            </div>
                                            <div className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground/60">
                                                {new Date(r.readAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8 text-muted-foreground text-[11px] font-bold uppercase tracking-wider italic">
                                    {dict.announcements?.read_tracking?.no_reads || "Brak odczytań"}
                                </div>
                            )}
                        </div>
                    </div>
                </div>, document.body
            )}

            {/* Create Modal (Admin) */}
            {isCreateModalOpen && isAdmin && (
                <CreateAnnouncementModal
                    onClose={() => {
                        setIsCreateModalOpen(false)
                        setEditData(null)
                    }}
                    onSuccess={() => {
                        setIsCreateModalOpen(false)
                        setEditData(null)
                        fetchAnnouncements()
                    }}
                    dict={dict}
                    session={session}
                    editData={editData}
                />
            )}
        </>
    )
}

function CreateAnnouncementModal({ onClose, onSuccess, dict, session, editData }: any) {
    const [loading, setLoading] = useState(false)
    const [formData, setFormData] = useState({
        title: editData?.title || "",
        body: editData?.body || "",
        priority: editData?.priority || "normal",
        isPinned: editData?.isPinned || false
    })

    const isEditMode = !!editData

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        const res = isEditMode
            ? await updateAnnouncement(editData.id, formData)
            : await createAnnouncement(formData)

        if (res.success) {
            onSuccess()
        } else {
            alert(res.error)
        }
        setLoading(false)
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="absolute inset-0 bg-black/90 backdrop-blur-md" onClick={onClose} />
            <form onSubmit={handleSubmit} className="relative w-full max-w-3xl bg-[#0D0F0F] border border-primary/30 rounded-lg shadow-2xl flex flex-col overflow-hidden max-h-[90vh]">
                {/* Compact Header */}
                <div className="px-5 py-3 border-b border-border/20 flex items-center justify-between bg-primary/5">
                    <div className="flex items-center gap-2 text-primary">
                        {isEditMode ? <Edit2 className="size-4" /> : <Plus className="size-4" />}
                        <h2 className="text-[10px] font-black uppercase tracking-[.25em]">
                            {isEditMode ? dict.announcements.edit_announcement : dict.announcements.create_modal}
                        </h2>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 hover:bg-white/5 rounded-full transition-colors text-muted-foreground hover:text-white">
                        <X size={18} />
                    </button>
                </div>

                {/* Compact Form */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                    {/* Title */}
                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black uppercase tracking-widest text-primary/60">{dict.announcements.form.title}</label>
                        <input
                            required
                            value={formData.title}
                            onChange={e => setFormData({ ...formData, title: e.target.value })}
                            className="w-full bg-white/[0.03] border border-border/50 rounded px-4 py-3 text-base font-black uppercase tracking-tight italic placeholder:opacity-20 focus:outline-none focus:border-primary/50 transition-colors"
                            placeholder={dict.announcements.form.title_placeholder}
                        />
                    </div>

                    {/* Priority + Pinned (inline) */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-primary/60">{dict.announcements.form.priority}</label>
                            <select
                                value={formData.priority}
                                onChange={e => setFormData({ ...formData, priority: e.target.value })}
                                className="w-full bg-[#0D0F0F] border border-border/50 rounded px-3 py-2.5 text-[10px] font-black uppercase tracking-widest focus:outline-none focus:border-primary/50 transition-all cursor-pointer"
                            >
                                <option value="normal">{dict.announcements.priority.normal}</option>
                                <option value="high">{dict.announcements.priority.high}</option>
                                <option value="critical">{dict.announcements.priority.critical}</option>
                            </select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-primary/60">Options</label>
                            <label className="flex items-center gap-2 w-full bg-[#0D0F0F] border border-border/50 rounded px-3 py-2.5 cursor-pointer hover:bg-white/5 transition-all">
                                <input
                                    type="checkbox"
                                    checked={formData.isPinned}
                                    onChange={e => setFormData({ ...formData, isPinned: e.target.checked })}
                                    className="size-3.5 accent-primary"
                                />
                                <span className="text-[10px] font-black uppercase tracking-widest text-foreground">{dict.announcements.form.pinned}</span>
                            </label>
                        </div>
                    </div>

                    {/* Rich Text Editor - Main Focus */}
                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black uppercase tracking-widest text-primary/60">{dict.announcements.form.body}</label>
                        <div className="min-h-[300px]">
                            <RichTextEditor
                                content={formData.body}
                                onChange={(html) => setFormData({ ...formData, body: html })}
                                placeholder={dict.announcements.form.body_placeholder}
                                minHeight="300px"
                            />
                        </div>
                    </div>
                </div>

                {/* Compact Footer */}
                <div className="px-5 py-3 bg-muted/10 border-t border-border/20 flex gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-2.5 bg-muted/20 text-muted-foreground border border-border/50 text-[10px] font-black uppercase tracking-widest rounded hover:bg-muted/30 transition-all"
                    >
                        {dict.common.cancel}
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex-1 py-2.5 bg-primary text-primary-foreground text-[10px] font-black uppercase tracking-widest rounded border border-primary/50 shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading ? 'TRANSMITTING...' : (
                            <>
                                <Send size={14} />
                                {isEditMode ? dict.announcements.save_changes : dict.announcements.form.publish}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    )
}
