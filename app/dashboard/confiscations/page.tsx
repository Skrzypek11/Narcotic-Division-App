"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useTranslation } from "@/lib/i18n"
import {
    getConfiscations,
    deleteConfiscation,
    getDeletedConfiscations,
    restoreConfiscation,
    getDrugTypes
} from "@/app/actions/confiscations"
import { Plus, Search, Scale, FileText, Trash2, RotateCcw, Archive, ChevronUp, ChevronDown } from "lucide-react"
import { Modal } from "@/components/ui/Modal"
import { PageHeader } from "@/components/dashboard/PageHeader"
import { CreateConfiscationModal } from "@/components/confiscations/CreateConfiscationModal"

export default function ConfiscationsPage() {
    const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null)
    const [drugFilter, setDrugFilter] = useState<string>("ALL")
    const [availableDrugTypes, setAvailableDrugTypes] = useState<string[]>([])
    const [isDrugFilterOpen, setIsDrugFilterOpen] = useState(false)
    const [showCreateModal, setShowCreateModal] = useState(false)

    const { dict } = useTranslation()
    const [confiscations, setConfiscations] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState("")

    // Deleted Items State
    const [showDeletedModal, setShowDeletedModal] = useState(false)
    const [deletedItems, setDeletedItems] = useState<any[]>([])
    const [loadingDeleted, setLoadingDeleted] = useState(false)

    useEffect(() => {
        loadData()
        loadDrugTypes()
    }, [])

    async function loadDrugTypes() {
        const types = await getDrugTypes()
        if (types && types.length > 0) {
            setAvailableDrugTypes(types)
        } else {
            // Fallback to dictionary keys if DB is empty to avoid empty filter
            setAvailableDrugTypes(Object.keys(dict.confiscations?.types || {}).map(k => k.toUpperCase()))
        }
    }

    async function loadData() {
        setLoading(true)
        const data = await getConfiscations()
        setConfiscations(data)
        setLoading(false)
    }

    const handleCreateSuccess = () => {
        loadData()
    }

    async function openDeletedModal() {
        setShowDeletedModal(true)
        setLoadingDeleted(true)
        const data = await getDeletedConfiscations()
        setDeletedItems(data)
        setLoadingDeleted(false)
    }

    async function handleDelete(id: string) {
        if (!confirm(dict.common?.confirm_delete || "Are you sure?")) return

        const res = await deleteConfiscation(id)
        if (res.success) {
            loadData()
        } else {
            alert(res.error || "Failed to delete")
        }
    }

    async function handleRestore(id: string) {
        const res = await restoreConfiscation(id)
        if (res.success) {
            // Remove from local list
            setDeletedItems(prev => prev.filter(i => i.id !== id))
            // Refresh main list
            loadData()
        } else {
            alert(res.error || "Failed to restore")
        }
    }

    const handleSort = (key: string) => {
        let direction: 'asc' | 'desc' = 'asc'
        if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc'
        }
        setSortConfig({ key, direction })
    }

    const filteredConfiscations = confiscations
        .filter(item => {
            const matchesSearch = (
                (item.citizenName?.toLowerCase().includes(filter.toLowerCase())) ||
                (item.drugType?.toLowerCase().includes(filter.toLowerCase())) ||
                (item.officer?.rpName?.toLowerCase().includes(filter.toLowerCase()))
            )
            const matchesDrug = drugFilter === "ALL" || item.drugType === drugFilter
            return matchesSearch && matchesDrug
        })
        .sort((a, b) => {
            if (!sortConfig) return 0

            let aValue: any = a[sortConfig.key]
            let bValue: any = b[sortConfig.key]

            if (sortConfig.key === 'officer') {
                aValue = a.officer?.rpName || ''
                bValue = b.officer?.rpName || ''
            } else if (sortConfig.key === 'citizen') {
                aValue = a.citizenName || ''
                bValue = b.citizenName || ''
            }

            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1
            return 0
        })

    return (
        <div className="animate-fade-in space-y-6 pb-20">
            {/* Header */}
            <PageHeader
                title={dict.confiscations.title}
                description={dict.confiscations.subtitle}
                icon={Scale}
                breadcrumbs={
                    <>
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary/70">
                            {dict.sidebar.operations}
                        </span>
                        <span className="text-border">/</span>
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-foreground">
                            {dict.confiscations.title}
                        </span>
                    </>
                }
            >
                <button
                    onClick={openDeletedModal}
                    className="flex items-center gap-2 bg-destructive/10 hover:bg-destructive/20 text-destructive px-4 py-2 rounded-md text-[11px] font-black uppercase tracking-widest transition-all"
                >
                    <Trash2 size={16} />
                    Kosz
                </button>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-2 rounded-md text-[11px] font-black uppercase tracking-widest transition-all shadow-lg shadow-primary/20"
                >
                    <Plus size={16} />
                    {dict.confiscations.create}
                </button>
            </PageHeader>

            {/* Modal */}
            <CreateConfiscationModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onSuccess={handleCreateSuccess}
            />

            {/* List */}
            <div className="card-container min-h-[400px]">
                {loading ? (
                    <div className="p-12 text-center text-muted-foreground animate-pulse uppercase">
                        {dict.confiscations.loading}
                    </div>
                ) : (
                    <div className="overflow-visible">
                        <table className="w-full caption-bottom text-sm border-separate border-spacing-y-2">
                            <thead className="[&_tr]:border-b">
                                <tr className="border-b border-border transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground w-[250px]">
                                        <div className="flex items-center gap-2">
                                            <div className="relative flex-1">
                                                <Search className="absolute left-0 top-1/2 -translate-y-1/2 text-muted-foreground w-3.5 h-3.5" />
                                                <input
                                                    type="text"
                                                    value={filter}
                                                    onChange={(e) => setFilter(e.target.value)}
                                                    placeholder={dict.confiscations.list.citizen}
                                                    className="w-full bg-transparent border-none p-0 pl-6 text-xs font-bold uppercase tracking-wider placeholder:text-muted-foreground/50 focus:outline-none focus:ring-0"
                                                />
                                            </div>
                                            <div
                                                className="cursor-pointer hover:text-primary transition-colors"
                                                onClick={() => handleSort('citizen')}
                                                title="Sort by Name"
                                            >
                                                {sortConfig?.key === 'citizen' && (sortConfig.direction === 'asc' ? <ChevronUp size={14} /> : <ChevronDown size={14} />)}
                                                {!sortConfig || sortConfig.key !== 'citizen' ? <ChevronDown size={14} className="opacity-30" /> : null}
                                            </div>
                                        </div>
                                    </th>
                                    <th
                                        className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer hover:text-primary transition-colors"
                                        onClick={() => handleSort('quantity')}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] uppercase tracking-widest font-bold">{dict.confiscations.list.quantity}</span>
                                            {sortConfig?.key === 'quantity' && (sortConfig.direction === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                                        </div>
                                    </th>
                                    <th
                                        className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer hover:text-primary transition-colors"
                                        onClick={() => handleSort('createdAt')}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] uppercase tracking-widest font-bold">{dict.confiscations.list.date}</span>
                                            {sortConfig?.key === 'createdAt' && (sortConfig.direction === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                                        </div>
                                    </th>
                                    <th
                                        className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer hover:text-primary transition-colors"
                                        onClick={() => handleSort('officer')}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-[10px] uppercase tracking-widest font-bold">{dict.confiscations.list.officer}</span>
                                            {sortConfig?.key === 'officer' && (sortConfig.direction === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                                        </div>
                                    </th>
                                    <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground relative w-[180px]">
                                        <div
                                            className="flex items-center gap-2 cursor-pointer hover:text-primary transition-colors"
                                            onClick={() => setIsDrugFilterOpen(!isDrugFilterOpen)}
                                        >
                                            <span className="text-[10px] uppercase tracking-widest font-bold">
                                                {drugFilter === 'ALL' ? 'TYP NARKOTYKU' : drugFilter}
                                            </span>
                                            <ChevronDown size={12} />
                                        </div>

                                        {/* Dropdown */}
                                        {isDrugFilterOpen && (
                                            <>
                                                <div
                                                    className="fixed inset-0 z-40"
                                                    onClick={() => setIsDrugFilterOpen(false)}
                                                />
                                                <div className="absolute top-10 left-0 z-50 w-48 bg-card border border-border rounded-md shadow-xl py-1 animate-in fade-in zoom-in-95 duration-100 max-h-60 overflow-y-auto">
                                                    <button
                                                        onClick={() => { setDrugFilter("ALL"); setIsDrugFilterOpen(false) }}
                                                        className={`w-full text-left px-4 py-2 text-[10px] font-bold uppercase tracking-wider hover:bg-muted transition-colors ${drugFilter === 'ALL' ? 'text-primary' : 'text-muted-foreground'}`}
                                                    >
                                                        WSZYSTKIE
                                                    </button>
                                                    {availableDrugTypes.map((type) => (
                                                        <button
                                                            key={type}
                                                            onClick={() => { setDrugFilter(type); setIsDrugFilterOpen(false) }}
                                                            className={`w-full text-left px-4 py-2 text-[10px] font-bold uppercase tracking-wider hover:bg-muted transition-colors ${drugFilter === type ? 'text-primary' : 'text-muted-foreground'}`}
                                                        >
                                                            {type}
                                                        </button>
                                                    ))}
                                                </div>
                                            </>
                                        )}
                                    </th>
                                    <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground">
                                        <span className="text-[10px] uppercase tracking-widest font-bold">{dict.common.actions}</span>
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredConfiscations.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="p-12 text-center text-small text-muted-foreground uppercase tracking-[0.2em] font-black italic">
                                            {dict.confiscations.list.no_records}
                                        </td>
                                    </tr>
                                ) : (
                                    filteredConfiscations.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="group bg-card hover:bg-muted/30 transition-all shadow-sm border border-primary/20 hover:border-primary/50 last:border-b-primary/20 rounded-md relative"
                                        >
                                            <td className="p-3 first:rounded-l-md border-y border-l border-primary/20 group-hover:border-primary/50 my-2 font-medium text-foreground text-small">
                                                {item.citizenName || dict.common.unknown}
                                            </td>
                                            <td className="p-3 border-y border-primary/20 group-hover:border-primary/50 font-mono text-primary font-bold text-xs">
                                                {item.quantity} g
                                            </td>
                                            <td className="p-3 border-y border-primary/20 group-hover:border-primary/50 text-[11px] text-muted-foreground uppercase tracking-wider font-bold">
                                                {new Date(item.createdAt).toLocaleDateString()}
                                            </td>
                                            <td className="p-3 border-y border-primary/20 group-hover:border-primary/50">
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded bg-primary/10 flex items-center justify-center text-[10px] font-black text-primary">
                                                        {item.officer?.rpName?.charAt(0)}
                                                    </div>
                                                    <span className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground group-hover:text-foreground transition-colors">
                                                        {item.officer?.rpName}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="p-3 border-y border-primary/20 group-hover:border-primary/50">
                                                <span className="inline-flex items-center px-2 py-1 rounded text-[10px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                                                    {(dict.confiscations.types as any)[item.drugType.toLowerCase()] || item.drugType}
                                                </span>
                                            </td>
                                            <td className="p-3 border-y border-r border-primary/20 group-hover:border-primary/50 last:rounded-r-md text-right">
                                                <button
                                                    onClick={() => handleDelete(item.id)}
                                                    className="p-2 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded transition-colors"
                                                    title="Delete"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Deleted Items Modal */}
            <Modal
                isOpen={showDeletedModal}
                onClose={() => setShowDeletedModal(false)}
                title={dict.confiscations.trash?.title || "Deleted Confiscations"}
                size="4xl"
            >
                <div className="space-y-4">
                    <p className="text-muted-foreground text-small">
                        {dict.confiscations.trash?.description || "Items deleted within the last 30 days can be restored here."}
                    </p>

                    {loadingDeleted ? (
                        <div className="p-8 text-center animate-pulse uppercase text-[10px] font-bold tracking-widest text-muted-foreground">
                            {dict.confiscations.trash?.loading || "Loading Archive..."}
                        </div>
                    ) : deletedItems.length === 0 ? (
                        <div className="p-8 text-center uppercase text-[10px] font-bold tracking-widest text-muted-foreground">
                            {dict.confiscations.trash?.empty || "No deleted items found."}
                        </div>
                    ) : (
                        <div className="overflow-x-auto border border-border rounded-md">
                            <table className="w-full">
                                <thead className="bg-muted/10 border-b border-border">
                                    <tr className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">
                                        <th className="px-3 py-2 text-left">{dict.confiscations.trash?.table?.citizen || "Citizen"}</th>
                                        <th className="px-3 py-2 text-left">{dict.confiscations.trash?.table?.drug || "Drug"}</th>
                                        <th className="px-3 py-2 text-right">{dict.confiscations.trash?.table?.quantity || "Quantity"}</th>
                                        <th className="px-3 py-2 text-left">{dict.confiscations.trash?.table?.officer || "Officer"}</th>
                                        <th className="px-3 py-2 text-left">{dict.confiscations.trash?.table?.deleted || "Deleted"}</th>
                                        <th className="px-3 py-2 text-right">{dict.confiscations.trash?.table?.action || "Action"}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deletedItems.map((item) => (
                                        <tr key={item.id} className="border-b border-border/50 text-[11px]">
                                            <td className="px-3 py-2 font-bold">{item.citizenName || "-"}</td>
                                            <td className="px-3 py-2">{item.drugType}</td>
                                            <td className="px-3 py-2 text-right font-mono">{item.quantity}g</td>
                                            <td className="px-3 py-2">{item.officer?.rpName}</td>
                                            <td className="px-3 py-2 opacity-70">
                                                {item.deletedAt ? new Date(item.deletedAt).toLocaleDateString() : '-'}
                                            </td>
                                            <td className="px-3 py-2 text-right">
                                                <button
                                                    onClick={() => handleRestore(item.id)}
                                                    className="flex items-center gap-1.5 ml-auto bg-primary/10 hover:bg-primary/20 text-primary px-2 py-1 rounded text-[9px] font-black uppercase tracking-wider transition-colors"
                                                >
                                                    <RotateCcw size={10} />
                                                    {dict.confiscations.trash?.restore || "Restore"}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </Modal>
        </div>
    )
}
