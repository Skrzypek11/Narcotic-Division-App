"use client"

import { useState, useEffect, useCallback } from "react"
import { useSession } from "next-auth/react"
import { useTranslation } from "@/lib/i18n"
import { getCompendiumDocs, createCompendiumDoc, getCategories, deleteCompendiumDoc, updateCompendiumDoc } from "@/app/actions/library"
import {
    BookOpen, Search, Folder, FileText,
    Plus, Hash, Clock, User, X, Save,
    Trash2, ChevronLeft, Library, Edit2
} from "lucide-react"

import RichTextEditor from "@/components/shared/RichTextEditor"
import { PageHeader } from "@/components/dashboard/PageHeader"

// Helper to strip HTML tags
const stripHtml = (html: string) => {
    if (typeof window === 'undefined') return html
    const tmp = document.createElement("div")
    tmp.innerHTML = html
    return tmp.textContent || tmp.innerText || ""
}

export default function LibraryPage() {
    const { data: session } = useSession()
    const { dict } = useTranslation()
    const [docs, setDocs] = useState<any[]>([])
    const [categories, setCategories] = useState<string[]>([])
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
    const [selectedDoc, setSelectedDoc] = useState<any>(null)
    const [searchQuery, setSearchQuery] = useState("")
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
    const [editData, setEditData] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    const fetchData = useCallback(async () => {
        setLoading(true)
        const [docsData, catsData] = await Promise.all([
            getCompendiumDocs(undefined), // Always fetch all docs
            getCategories()
        ])
        setDocs(docsData)
        setCategories(catsData)
        setLoading(false)
    }, [])

    useEffect(() => {
        fetchData()
    }, [fetchData])

    // Global search - searches across ALL docs
    const filteredDocs = docs.filter(doc =>
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.tags?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        stripHtml(doc.body).toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.author.rpName.toLowerCase().includes(searchQuery.toLowerCase())
    )

    // Filter by selected category if viewing library
    const displayDocs = selectedCategory
        ? filteredDocs.filter(doc => doc.category === selectedCategory)
        : filteredDocs

    const isAdmin = (session?.user?.accessLevel || 0) >= 90 || session?.user?.isRoot

    // Get doc count per category
    const getCategoryCount = (cat: string) => docs.filter(d => d.category === cat).length

    return (
        <div className="flex flex-col gap-0 animate-fade-in pb-6">
            {/* Header */}
            <div className="shrink-0">
                <PageHeader
                    title={dict.kompendium.title || "Library"}
                    description={dict.kompendium.description || "Operational Intelligence Database"}
                    icon={BookOpen}
                    breadcrumbs={
                        <>
                            <span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary/70">
                                {dict.sidebar.operations}
                            </span>
                            <span className="text-border">/</span>
                            <span className="text-[10px] uppercase tracking-[0.2em] font-black text-foreground">
                                {dict.sidebar.kompendium}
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
                            {dict.kompendium.add_material || "Add Material"}
                        </button>
                    )}
                </PageHeader>
            </div>

            {/* Toolbar: Search & Index Info */}
            <div className="shrink-0 flex items-center justify-between gap-4 px-1 pb-4">
                {/* Search Bar */}
                <div className="relative group flex-1 max-w-md">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-primary/40 group-focus-within:text-primary transition-colors">
                        <Search size={16} />
                    </div>
                    <input
                        type="text"
                        placeholder={dict.kompendium.search || "Search materials..."}
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="w-full bg-muted/20 border border-border rounded-md pl-10 pr-4 py-2.5 text-sm font-medium focus:outline-none focus:border-primary/40 focus:bg-muted/40 transition-all placeholder:text-muted-foreground/40 italic"
                    />
                </div>

                {/* Index Info / Context Stats */}
                <div className="flex items-center gap-4">
                    {!selectedDoc && (
                        selectedCategory ? (
                            /* Category Context */
                            <div className="flex items-center gap-4 animate-in fade-in slide-in-from-right-4 duration-300">
                                <button
                                    onClick={() => setSelectedCategory(null)}
                                    className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-all bg-muted/10 px-3 py-1.5 rounded hover:bg-muted/20"
                                >
                                    <ChevronLeft size={12} /> {dict.kompendium.all_records || "All Libraries"}
                                </button>
                                <div className="h-4 w-px bg-border/30" />
                                <div className="flex items-center gap-3">
                                    <Folder size={16} className="text-primary" />
                                    <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-foreground italic">{selectedCategory}</h3>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
                                        {displayDocs.length} {dict.kompendium.entries_found || "materials"}
                                    </span>
                                </div>
                            </div>
                        ) : (
                            /* Root Index Context */
                            <div className="flex items-center gap-4 animate-in fade-in slide-in-from-right-4 duration-300">
                                <div className="flex items-center gap-3">
                                    <Library size={16} className="text-primary" />
                                    <h3 className="text-[11px] font-black uppercase tracking-[0.2em] text-foreground italic">
                                        {dict.kompendium.library_index || "Library Index"}
                                    </h3>
                                </div>
                                <div className="h-4 w-px bg-border/30" />
                                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
                                    {categories.length} {dict.kompendium.libraries || "libraries"} • {docs.length} {dict.kompendium.total_materials || "materials"}
                                </span>
                            </div>
                        )
                    )}
                </div>
            </div>

            {/* Main Content */}
            <div className="shrink-0">
                {selectedDoc ? (
                    /* Material Viewer */
                    <div className="card-container flex flex-col">
                        {/* Viewer Header */}
                        <div className="p-6 border-b border-border bg-muted/30 flex items-center justify-between shrink-0">
                            <button
                                onClick={() => setSelectedDoc(null)}
                                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-primary transition-all"
                            >
                                <ChevronLeft size={14} /> {dict.kompendium.back_to_library || "Back"}
                            </button>
                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-primary/60 bg-primary/5 px-3 py-1.5 rounded border border-primary/20">
                                    <Folder size={12} /> {selectedDoc.category}
                                </div>
                                {isAdmin && (
                                    <>
                                        <button
                                            onClick={() => {
                                                setEditData(selectedDoc)
                                                setIsCreateModalOpen(true)
                                                setSelectedDoc(null)
                                            }}
                                            className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-primary hover:bg-primary/10 px-3 py-1.5 rounded border border-primary/20 transition-colors"
                                        >
                                            <Edit2 size={12} /> {dict.kompendium.edit || "Edit"}
                                        </button>
                                        <button
                                            onClick={async () => {
                                                if (confirm(dict.kompendium.delete_confirm)) {
                                                    const res = await deleteCompendiumDoc(selectedDoc.id)
                                                    if (res.success) {
                                                        setSelectedDoc(null)
                                                        fetchData()
                                                    } else {
                                                        alert(res.error)
                                                    }
                                                }
                                            }}
                                            className="flex items-center gap-2 text-[9px] font-black uppercase tracking-widest text-red-500 hover:bg-red-500/10 px-3 py-1.5 rounded border border-red-500/20 transition-colors"
                                        >
                                            <Trash2 size={12} /> {dict.kompendium.delete || "Delete"}
                                        </button>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Viewer Content */}
                        <div className="p-12 custom-scrollbar">
                            <style dangerouslySetInnerHTML={{
                                __html: `
                                .library-content * {
                                    word-break: break-word !important;
                                    overflow-wrap: break-word !important;
                                }
                                .library-content ul {
                                    list-style-type: disc !important;
                                    padding-left: 1.5rem !important;
                                    margin: 0.5rem 0 !important;
                                }
                                .library-content ol {
                                    list-style-type: decimal !important;
                                    padding-left: 1.5rem !important;
                                    margin: 0.5rem 0 !important;
                                }
                                .library-content li {
                                    margin: 0.25rem 0 !important;
                                    display: list-item !important;
                                }
                                .library-content blockquote {
                                    border-left: 3px solid hsl(var(--primary)) !important;
                                    padding-left: 1rem !important;
                                    margin: 0.5rem 0 !important;
                                    font-style: italic !important;
                                    opacity: 0.8 !important;
                                }
                                .library-content h1 {
                                    font-size: 1.5rem !important;
                                    font-weight: 900 !important;
                                    margin: 1rem 0 0.5rem !important;
                                }
                                .library-content h2 {
                                    font-size: 1.25rem !important;
                                    font-weight: 800 !important;
                                    margin: 0.75rem 0 0.5rem !important;
                                }
                                .library-content p {
                                    margin: 0.5rem 0 !important;
                                }
                            `}} />
                            <div className="max-w-4xl mx-auto space-y-8">
                                {/* Title */}
                                <h1 className="text-4xl font-black uppercase italic tracking-tighter leading-none text-foreground">
                                    {selectedDoc.title}
                                </h1>

                                {/* Metadata */}
                                <div className="flex items-center gap-6 py-4 border-y border-border/10 text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
                                    <div className="flex flex-col gap-1.5">
                                        <span className="text-[8px] text-primary/40">{dict.kompendium.author || "Author"}</span>
                                        <span className="flex items-center gap-2"><User size={12} className="text-primary/60" /> {selectedDoc.author.rpName}</span>
                                    </div>
                                    <div className="h-6 w-px bg-border/20" />
                                    <div className="flex flex-col gap-1.5">
                                        <span className="text-[8px] text-primary/40">{dict.kompendium.date || "Date"}</span>
                                        <span className="flex items-center gap-2"><Clock size={12} className="text-primary/60" /> {new Date(selectedDoc.createdAt).toLocaleString()}</span>
                                    </div>
                                    {selectedDoc.tags && (
                                        <>
                                            <div className="h-6 w-px bg-border/20" />
                                            <div className="flex flex-col gap-1.5">
                                                <span className="text-[8px] text-primary/40">{dict.kompendium.tags || "Tags"}</span>
                                                <span className="flex items-center gap-2">
                                                    <Hash size={12} className="text-primary/60" />
                                                    <div className="flex gap-2">
                                                        {selectedDoc.tags.split(',').map((t: string) => (
                                                            <span key={t} className="px-1.5 py-0.5 bg-primary/10 rounded-sm text-primary">{t.trim()}</span>
                                                        ))}
                                                    </div>
                                                </span>
                                            </div>
                                        </>
                                    )}
                                </div>

                                {/* Body Content */}
                                <div className="library-content prose prose-sm dark:prose-invert max-w-none text-foreground/95 leading-relaxed selection:bg-primary selection:text-white break-words" style={{ overflowWrap: 'break-word', wordBreak: 'break-word' }} dangerouslySetInnerHTML={{ __html: selectedDoc.body }} />
                            </div>
                        </div>
                    </div>
                ) : selectedCategory ? (
                    /* Materials Grid (within selected library) */
                    <div className="card-container flex flex-col">
                        <div className="p-6 custom-scrollbar">
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                {displayDocs.map(doc => (
                                    <button
                                        key={doc.id}
                                        onClick={() => setSelectedDoc(doc)}
                                        className="p-6 bg-muted/10 border border-border/50 rounded-lg hover:border-primary/40 hover:bg-primary/5 transition-all text-left flex flex-col group relative overflow-hidden"
                                    >
                                        <h4 className="text-sm font-black uppercase tracking-tight text-foreground group-hover:text-primary transition-colors leading-tight italic mb-3">
                                            {doc.title}
                                        </h4>
                                        <p className="text-[11px] text-muted-foreground/60 line-clamp-2 mb-4">
                                            {stripHtml(doc.body)}
                                        </p>
                                        <div className="mt-auto pt-4 border-t border-border/10 flex items-center justify-between text-[8px] font-black uppercase tracking-widest text-muted-foreground/40">
                                            <span className="flex items-center gap-1"><User size={10} /> {doc.author.lastName}</span>
                                            <span className="flex items-center gap-1"><Clock size={10} /> {new Date(doc.createdAt).toLocaleDateString()}</span>
                                        </div>
                                        <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-10 transition-opacity">
                                            <FileText size={40} />
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : (
                    /* Library Cards Grid */
                    <div className="card-container flex flex-col">
                        <div className="p-6 custom-scrollbar">
                            {loading ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                                    {Array.from({ length: 6 }).map((_, i) => (
                                        <div key={i} className="h-32 bg-muted/20 border border-border/40 rounded-lg animate-pulse" />
                                    ))}
                                </div>
                            ) : categories.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                                    {categories.map(cat => {
                                        const count = getCategoryCount(cat)
                                        return (
                                            <button
                                                key={cat}
                                                onClick={() => setSelectedCategory(cat)}
                                                className="p-8 bg-gradient-to-br from-muted/20 to-muted/5 border border-border/50 rounded-lg hover:border-primary/40 hover:from-primary/10 hover:to-primary/5 transition-all text-left flex flex-col group relative overflow-hidden backdrop-blur-sm"
                                            >
                                                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                                                    <Folder size={60} />
                                                </div>
                                                <div className="relative z-10">
                                                    <div className="flex items-center gap-3 mb-4">
                                                        <div className="p-2 bg-primary/10 rounded border border-primary/20">
                                                            <Folder size={20} className="text-primary" />
                                                        </div>
                                                    </div>
                                                    <h4 className="text-base font-black uppercase tracking-tight text-foreground group-hover:text-primary transition-colors leading-tight italic mb-2">
                                                        {cat}
                                                    </h4>
                                                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">
                                                        {count} {count === 1 ? 'material' : 'materials'}
                                                    </p>
                                                </div>
                                            </button>
                                        )
                                    })}
                                </div>
                            ) : (
                                <div className="h-full flex flex-col items-center justify-center gap-4 opacity-40 grayscale">
                                    <Library size={48} className="text-muted-foreground" />
                                    <p className="text-[11px] text-muted-foreground font-black uppercase tracking-[0.4em] italic">
                                        {dict.kompendium.no_libraries || "No libraries found"}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Create/Edit Modal */}
            {isCreateModalOpen && isAdmin && (
                <CreateDocModal
                    onClose={() => {
                        setIsCreateModalOpen(false)
                        setEditData(null)
                    }}
                    onSuccess={() => {
                        setIsCreateModalOpen(false)
                        setEditData(null)
                        fetchData()
                    }}
                    dict={dict}
                    session={session}
                    editData={editData}
                />
            )}
        </div>
    )
}

function CreateDocModal({ onClose, onSuccess, dict, session, editData }: any) {
    const [loading, setLoading] = useState(false)
    const isEditMode = !!editData
    const [formData, setFormData] = useState({
        title: editData?.title || "",
        category: editData?.category || "",
        body: editData?.body || "",
        tags: editData?.tags || ""
    })

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        const res = isEditMode
            ? await updateCompendiumDoc(editData.id, {
                title: formData.title,
                category: formData.category,
                body: formData.body,
                tags: formData.tags,
                updatedAt: new Date()
            })
            : await createCompendiumDoc({
                ...formData
            })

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
                {/* Header */}
                <div className="px-5 py-3 border-b border-border/20 flex items-center justify-between bg-primary/5">
                    <div className="flex items-center gap-2 text-primary">
                        <Plus className="size-4" />
                        <h2 className="text-[10px] font-black uppercase tracking-[.25em]">
                            {isEditMode ? dict.kompendium.edit : dict.kompendium.add_material}
                        </h2>
                    </div>
                    <button type="button" onClick={onClose} className="p-1.5 hover:bg-white/5 rounded-full transition-colors text-muted-foreground hover:text-white">
                        <X size={18} />
                    </button>
                </div>

                {/* Form */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
                    {/* Title & Library */}
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-primary/60">
                                {dict.kompendium.form?.title || "Title"}
                            </label>
                            <input
                                required
                                value={formData.title}
                                onChange={e => setFormData({ ...formData, title: e.target.value })}
                                placeholder={dict.kompendium.form?.title_placeholder || "Material title..."}
                                className="w-full bg-white/[0.03] border border-border/50 rounded px-4 py-3 text-base font-black uppercase tracking-tight italic placeholder:opacity-20 focus:outline-none focus:border-primary/50 transition-colors"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[9px] font-black uppercase tracking-widest text-primary/60">
                                {dict.kompendium.form?.library || "Library"}
                            </label>
                            <input
                                required
                                value={formData.category}
                                onChange={e => setFormData({ ...formData, category: e.target.value })}
                                placeholder={dict.kompendium.form?.library_placeholder || "e.g. Protocols"}
                                className="w-full bg-white/[0.03] border border-border/50 rounded px-4 py-3 text-base font-black uppercase tracking-tight italic placeholder:opacity-20 focus:outline-none focus:border-primary/50 transition-colors"
                            />
                        </div>
                    </div>

                    {/* Tags */}
                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black uppercase tracking-widest text-primary/60">
                            {dict.kompendium.form?.tags || "Tags"} ({dict.common.optional || "optional"})
                        </label>
                        <input
                            value={formData.tags}
                            onChange={e => setFormData({ ...formData, tags: e.target.value })}
                            placeholder={dict.kompendium.form?.tags_placeholder || "tag1, tag2, tag3"}
                            className="w-full bg-white/[0.03] border border-border/50 rounded px-4 py-3 text-sm font-medium placeholder:opacity-20 focus:outline-none focus:border-primary/50 transition-colors"
                        />
                    </div>

                    {/* Rich Text Editor */}
                    <div className="space-y-1.5">
                        <label className="text-[9px] font-black uppercase tracking-widest text-primary/60">
                            {dict.kompendium.form?.content || "Content"}
                        </label>
                        <div className="min-h-[300px]">
                            <RichTextEditor
                                content={formData.body}
                                onChange={(html) => setFormData({ ...formData, body: html })}
                                placeholder={dict.kompendium.form?.content_placeholder || "Type material content here..."}
                                minHeight="300px"
                                templateCategory="KOMPENDIUM"
                            />
                        </div>
                    </div>
                </div>

                {/* Footer */}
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
                        {loading ? 'SAVING...' : (
                            <>
                                <Save size={14} />
                                {isEditMode ? dict.kompendium.save_changes : (dict.kompendium.form?.save || "Save Material")}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </div>
    )
}
