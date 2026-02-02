"use client"

import { useState } from "react"
import { createRank, updateRank, deleteRank } from "@/app/actions/rank"
import { Shield, Lock, Trash2, Edit, Save, X, Plus } from "lucide-react"
import { useTranslation } from "@/lib/i18n"
import { useRouter } from "next/navigation"

interface RankManagementProps {
    ranks: {
        id: string
        name: string
        order: number
        systemRole: string
    }[]
    isRoot: boolean // User has override ROOT status
    userRole: string // User's assigned system role
}

export default function RankManagement({ ranks, isRoot, userRole }: RankManagementProps) {
    const { dict } = useTranslation()
    const router = useRouter()
    const [loading, setLoading] = useState(false)
    const [showForm, setShowForm] = useState(false)
    const [editingRank, setEditingRank] = useState<typeof ranks[0] | null>(null)

    // Helper to determine if current user can assign a high role
    const canAssignHighRole = isRoot || userRole === "ROOT"

    // In our logic, only ROOT user (isRoot=true) can assign roles "ROOT" or "ADMIN".
    // Regular ADMINs can create ranks but only with "MEMBER" or "GUEST" roles, according to requirements.
    // Logic check: "root moze oprocz tego co admin, nadawac dla stopnia rangę admina i roota"

    async function handleCreate(formData: FormData) {
        setLoading(true)
        const data = {
            name: formData.get("name") as string,
            order: parseInt(formData.get("order") as string),
            systemRole: formData.get("systemRole") as "GUEST" | "MEMBER" | "ADMIN" | "ROOT"
        }

        const res = await createRank(data)
        setLoading(false)

        if (res.success) {
            setShowForm(false)
            router.refresh()
        } else {
            alert(res.error)
        }
    }

    async function handleUpdate(formData: FormData) {
        if (!editingRank) return
        setLoading(true)
        const data = {
            name: formData.get("name") as string,
            order: parseInt(formData.get("order") as string),
            systemRole: formData.get("systemRole") as "GUEST" | "MEMBER" | "ADMIN" | "ROOT"
        }

        const res = await updateRank(editingRank.id, data)
        setLoading(false)

        if (res.success) {
            setEditingRank(null)
            router.refresh()
        } else {
            alert(res.error)
        }
    }

    async function handleDelete(id: string) {
        if (!confirm(dict.admin.ranks.delete_confirm)) return
        setLoading(true)
        const res = await deleteRank(id)
        setLoading(false)
        if (res.success) {
            router.refresh()
        } else {
            alert(res.error)
        }
    }


    return (
        <div className="animate-fade-in space-y-6 pb-12">
            {/* Header */}
            <header className="page-header bg-card border border-border p-6 rounded-md shadow-xl backdrop-blur-md bg-opacity-95">
                <div className="page-title-group">
                    <div className="flex items-center gap-2 text-muted-foreground mb-4">
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary/70">
                            {dict.sidebar.admin}
                        </span>
                        <span className="text-border">/</span>
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-foreground">
                            {dict.admin_panel.hub.ranks}
                        </span>
                    </div>

                    <div className="flex items-center gap-5">
                        <div className="w-14 h-14 bg-amber-500/10 rounded flex items-center justify-center text-amber-500 border border-amber-500/20 shadow-inner group">
                            <Shield size={28} className="group-hover:scale-110 transition-transform" />
                        </div>
                        <div>
                            <h1 className="page-title !italic !leading-none mb-1 text-amber-500">
                                {dict.admin.ranks.title}
                            </h1>
                            <p className="page-subtitle leading-none flex items-center gap-2">
                                <Lock size={10} className="text-amber-500" /> SYSTEM HIERARCHY MANAGER
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        className={showForm ? "btn-secondary !text-destructive !border-destructive/30" : "btn-primary !bg-amber-600 !border-amber-500 hover:!bg-amber-700"}
                        onClick={() => {
                            setShowForm(!showForm)
                            setEditingRank(null)
                        }}
                    >
                        {showForm ? <X size={16} /> : <Plus size={16} />}
                        {showForm ? dict.admin.ranks.cancel : dict.admin.ranks.create}
                    </button>
                </div>
            </header>

            {/* Creation Form */}
            {showForm && (
                <div className="card-container p-8 relative overflow-hidden animate-scale-in border-amber-500/20">
                    <div className="absolute top-0 left-0 w-1 h-full bg-amber-500/40"></div>
                    <form action={handleCreate} className="space-y-8">
                        <div className="flex items-center gap-3 border-b border-border pb-4 mb-6">
                            <Shield size={18} className="text-amber-500" />
                            <h2 className="text-small font-black uppercase tracking-[0.2em] text-foreground">
                                {dict.admin.ranks.create}
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            <div className="space-y-2 group">
                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-amber-500 transition-colors pl-1">
                                    {dict.admin.ranks.name}
                                </label>
                                <input
                                    name="name"
                                    required
                                    placeholder={dict.admin.ranks.placeholder_name}
                                    className="w-full bg-muted/20 border border-border rounded px-4 py-3 text-small font-bold text-foreground focus:outline-none focus:border-amber-500 focus:bg-muted/40 transition-all font-mono placeholder:text-muted-foreground/20"
                                />
                            </div>

                            <div className="space-y-2 group">
                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-amber-500 transition-colors pl-1">
                                    {dict.admin.ranks.order}
                                </label>
                                <input
                                    name="order"
                                    type="number"
                                    required
                                    placeholder="0-100"
                                    defaultValue={10}
                                    className="w-full bg-muted/20 border border-border rounded px-4 py-3 text-small font-bold text-foreground focus:outline-none focus:border-amber-500 focus:bg-muted/40 transition-all font-mono"
                                />
                            </div>

                            <div className="space-y-2 group">
                                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground group-focus-within:text-amber-500 transition-colors pl-1">
                                    {dict.admin.ranks.role}
                                </label>
                                <select
                                    name="systemRole"
                                    required
                                    className="w-full bg-muted/20 border border-border rounded px-4 py-3 text-small font-bold text-foreground focus:outline-none focus:border-amber-500 focus:bg-muted/40 transition-all appearance-none cursor-pointer uppercase tracking-tight"
                                >
                                    <option value="GUEST" className="bg-card">Guest (Limited)</option>
                                    <option value="MEMBER" className="bg-card">Member (Standard)</option>
                                    {/* Moderator role for report approval */}
                                    <option value="MODERATOR" className="bg-card font-semibold text-blue-400">Moderator (Reviewer)</option>
                                    {/* Only ROOT can create higher tier ranks */}
                                    {canAssignHighRole && (
                                        <>
                                            <option value="ADMIN" className="bg-card font-bold text-amber-500">Admin (Command)</option>
                                            <option value="ROOT" className="bg-card font-black text-red-500">Root (System Core)</option>
                                        </>
                                    )}
                                </select>
                            </div>
                        </div>

                        <div className="flex justify-end pt-6 border-t border-border">
                            <button
                                type="submit"
                                className="btn-primary !bg-amber-600 !border-amber-500 hover:!bg-amber-700 !px-10 !py-3.5"
                                disabled={loading}
                            >
                                {loading ? dict.admin.ranks.processing : dict.admin.ranks.save}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* List */}
            <div className="card-container">
                <div className="overflow-x-auto">
                    <table className="data-table">
                        <thead className="data-table-thead">
                            <tr>
                                <th className="data-table-th">Order</th>
                                <th className="data-table-th">Rank Designation</th>
                                <th className="data-table-th">System Role</th>
                                <th className="data-table-th text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {ranks.map(rank => (
                                <tr key={rank.id} className="data-table-tr group">
                                    {editingRank?.id === rank.id ? (
                                        // Edit Mode Row
                                        <td colSpan={4} className="p-0">
                                            <form action={handleUpdate} className="bg-muted/10 p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-end animate-fade-in border-l-2 border-amber-500">
                                                <div className="flex flex-col gap-1">
                                                    <label className="text-[9px] font-black uppercase text-muted-foreground">Order</label>
                                                    <input name="order" type="number" defaultValue={rank.order} className="bg-card border border-border rounded px-2 py-1 text-xs font-mono" />
                                                </div>
                                                <div className="flex flex-col gap-1 md:col-span-1">
                                                    <label className="text-[9px] font-black uppercase text-muted-foreground">Name</label>
                                                    <input name="name" defaultValue={rank.name} className="bg-card border border-border rounded px-2 py-1 text-xs font-bold uppercase" />
                                                </div>
                                                <div className="flex flex-col gap-1">
                                                    <label className="text-[9px] font-black uppercase text-muted-foreground">Role</label>
                                                    <select name="systemRole" defaultValue={rank.systemRole} className="bg-card border border-border rounded px-2 py-1 text-xs font-bold uppercase">
                                                        <option value="GUEST">Guest</option>
                                                        <option value="MEMBER">Member</option>
                                                        <option value="MODERATOR">Moderator</option>
                                                        {canAssignHighRole && (
                                                            <>
                                                                <option value="ADMIN">Admin</option>
                                                                <option value="ROOT">Root</option>
                                                            </>
                                                        )}
                                                        {!canAssignHighRole && (rank.systemRole === "ADMIN" || rank.systemRole === "ROOT") && (
                                                            <option value={rank.systemRole} disabled>{rank.systemRole} (Locked)</option>
                                                        )}
                                                    </select>
                                                </div>
                                                <div className="flex items-center gap-2 justify-end pb-0.5">
                                                    <button type="button" onClick={() => setEditingRank(null)} className="p-2 text-muted-foreground hover:text-foreground">
                                                        <X size={14} />
                                                    </button>
                                                    <button type="submit" className="flex items-center gap-2 px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black uppercase rounded shadow-sm">
                                                        <Save size={12} /> Save
                                                    </button>
                                                </div>
                                            </form>
                                        </td>
                                    ) : (
                                        // Display Mode Row
                                        <>
                                            <td className="data-table-td font-mono text-muted-foreground">
                                                {rank.order.toString().padStart(2, '0')}
                                            </td>
                                            <td className="data-table-td">
                                                <span className="text-small font-black uppercase text-foreground group-hover:text-amber-500 transition-colors">
                                                    {rank.name}
                                                </span>
                                            </td>
                                            <td className="data-table-td">
                                                <span className={`status-badge ${rank.systemRole === "ROOT" ? "text-red-500 bg-red-500/10 border-red-500/20" :
                                                        rank.systemRole === "ADMIN" ? "text-amber-500 bg-amber-500/10 border-amber-500/20" :
                                                            rank.systemRole === "MODERATOR" ? "text-blue-400 bg-blue-400/10 border-blue-400/20" :
                                                                "status-badge-draft"
                                                    }`}>
                                                    {rank.systemRole}
                                                </span>
                                            </td>
                                            <td className="data-table-td text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        onClick={() => setEditingRank(rank)}
                                                        className="p-2 text-muted-foreground hover:text-amber-500 transition-colors hover:bg-amber-500/10 rounded"
                                                    >
                                                        <Edit size={16} />
                                                    </button>
                                                    {canAssignHighRole && (
                                                        <button
                                                            onClick={() => handleDelete(rank.id)}
                                                            className="p-2 text-muted-foreground hover:text-destructive transition-colors hover:bg-destructive/10 rounded"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
