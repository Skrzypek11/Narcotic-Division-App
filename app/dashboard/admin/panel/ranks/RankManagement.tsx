"use client"

import { useState } from "react"
import { createRank, updateRank, deleteRank } from "@/app/actions/rank"
import { createSystemRole, updateSystemRole, deleteSystemRole } from "@/app/actions/roles"
import { Shield, Lock, Trash2, Edit, Save, X, Plus, Users, Key } from "lucide-react"
import { useTranslation } from "@/lib/i18n"
import { useRouter } from "next/navigation"
import { Rank, SystemRole, User } from "@prisma/client"

interface RankWithRole extends Rank {
    systemRole: SystemRole | null
}

interface RankManagementProps {
    ranks: RankWithRole[]
    systemRoles: SystemRole[]
    isRoot: boolean
    userAccessLevel: number
}

export default function RankManagement({ ranks, systemRoles, isRoot, userAccessLevel }: RankManagementProps) {
    const { dict } = useTranslation()
    const router = useRouter()

    // --- Rank State ---
    const [rankLoading, setRankLoading] = useState(false)
    const [showRankForm, setShowRankForm] = useState(false)
    const [editingRank, setEditingRank] = useState<RankWithRole | null>(null)

    // --- Role State ---
    const [roleLoading, setRoleLoading] = useState(false)
    const [showRoleForm, setShowRoleForm] = useState(false)
    const [editingRole, setEditingRole] = useState<SystemRole | null>(null)
    const [showPermissionsModal, setShowPermissionsModal] = useState(false)
    const [permissionsRole, setPermissionsRole] = useState<SystemRole | null>(null)

    // Helper to determine if current user can assign a high role
    const _canAssignHighRole = isRoot || userAccessLevel >= 90

    // ================== RANK HANDLERS ==================

    async function handleRankCreate(formData: FormData) {
        setRankLoading(true)
        const data = {
            name: formData.get("name") as string,
            order: parseInt(formData.get("order") as string),
            systemRoleId: formData.get("systemRoleId") as string
        }

        const res = await createRank(data)
        setRankLoading(false)

        if (res.success) {
            setShowRankForm(false)
            router.refresh()
        } else {
            alert(res.error)
        }
    }

    async function handleRankUpdate(formData: FormData) {
        if (!editingRank) return
        setRankLoading(true)
        const data = {
            name: formData.get("name") as string,
            order: parseInt(formData.get("order") as string),
            systemRoleId: formData.get("systemRoleId") as string
        }

        const res = await updateRank(editingRank.id, data)
        setRankLoading(false)

        if (res.success) {
            setEditingRank(null)
            router.refresh()
        } else {
            alert(res.error)
        }
    }

    async function handleRankDelete(id: string) {
        if (!confirm(dict.admin.ranks.delete_confirm)) return
        setRankLoading(true)
        const res = await deleteRank(id)
        setRankLoading(false)
        if (res.success) {
            router.refresh()
        } else {
            alert(res.error)
        }
    }

    // ================== ROLE HANDLERS ==================

    async function handleRoleSubmit(formData: FormData) {
        setRoleLoading(true)
        // If we are just editing basic info, keep existing permissions if not in form
        // But the form below includes basic fields. Permissions are handled via modal or hidden input?
        // Let's assume the basic form only edits Name, Level, Color. 
        // Permissions are updated separately or we include a hidden input if we want to support it here.
        // For now, let's keep permissions empty/default in create, and manage via modal?
        // Or simple text input for create.

        // Let's use the simplest approach: Basic Create/Edit form has Name, Level, Color. 
        // Permissions are managed via the Modal ONLY.

        if (editingRole) {
            // Preserve existing permissions
            formData.set("permissions", editingRole.permissions)
            const res = await updateSystemRole(editingRole.id, formData)
            if (res.success) {
                setEditingRole(null)
                setShowRoleForm(false)
                router.refresh()
            } else {
                alert(res.error)
            }
        } else {
            // New role defaults to empty permissions
            formData.set("permissions", "[]")
            const res = await createSystemRole(formData)
            if (res.success) {
                setShowRoleForm(false)
                router.refresh()
            } else {
                alert(res.error)
            }
        }
        setRoleLoading(false)
    }

    async function handleRoleDelete(id: string) {
        if (!confirm("Are you sure? This will fail if users are assigned to this role.")) return
        setRoleLoading(true)
        const res = await deleteSystemRole(id)
        setRoleLoading(false)
        if (res.success) router.refresh()
        else alert(res.error)
    }

    async function handlePermissionsSave(newPermissions: string[]) {
        if (!permissionsRole) return
        setRoleLoading(true)
        const formData = new FormData()
        formData.set("name", permissionsRole.name)
        formData.set("level", permissionsRole.level.toString())
        formData.set("color", permissionsRole.color)
        formData.set("permissions", JSON.stringify(newPermissions))

        const res = await updateSystemRole(permissionsRole.id, formData)
        setRoleLoading(false)

        if (res.success) {
            setShowPermissionsModal(false)
            setPermissionsRole(null)
            router.refresh()
        } else {
            alert(res.error)
        }
    }


    return (
        <div className="animate-fade-in space-y-10 pb-12">

            {/* ================= HEADER ================= */}
            <header className="page-header bg-card border border-border p-6 rounded-md shadow-xl backdrop-blur-md bg-opacity-95">
                <div className="page-title-group">
                    <div className="flex items-center gap-2 text-muted-foreground mb-4">
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary/70">
                            {dict.sidebar.admin}
                        </span>
                        <span className="text-border">/</span>
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-foreground">
                            Configuration
                        </span>
                    </div>

                    <div className="flex items-center gap-5">
                        <div className="w-14 h-14 bg-amber-500/10 rounded flex items-center justify-center text-amber-500 border border-amber-500/20 shadow-inner group">
                            <Shield size={28} className="group-hover:scale-110 transition-transform" />
                        </div>
                        <div>
                            <h1 className="page-title !italic !leading-none mb-1 text-amber-500">
                                Hierarchy & Roles
                            </h1>
                            <p className="page-subtitle leading-none flex items-center gap-2">
                                <Lock size={10} className="text-amber-500" /> SYSTEM ACCESS CONTROL
                            </p>
                        </div>
                    </div>
                </div>
            </header>

            {/* ================= SYSTEM ROLES SECTION ================= */}
            <section className="space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-2">
                    <div className="flex items-center gap-2">
                        <Key size={18} className="text-amber-500" />
                        <h2 className="text-sm font-black uppercase tracking-widest text-foreground">System Roles</h2>
                    </div>
                    <button
                        onClick={() => { setEditingRole(null); setShowRoleForm(!showRoleForm) }}
                        className="btn-secondary !text-xs !py-1 !px-3"
                    >
                        {showRoleForm ? "Cancel" : <><Plus size={12} /> New Role</>}
                    </button>
                </div>

                {/* Role Form */}
                {showRoleForm && (
                    <div className="card-container p-6 animate-scale-in border-amber-500/20 bg-amber-500/5">
                        <h3 className="text-[10px] font-black uppercase tracking-widest mb-4">
                            {editingRole ? "Edit Role Details" : "Create New System Role"}
                        </h3>
                        <form action={handleRoleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                            <div className="space-y-1">
                                <label className="text-[9px] font-bold uppercase text-muted-foreground">Role Name</label>
                                <input name="name" defaultValue={editingRole?.name} required className="input-field w-full bg-card border border-border p-2 rounded text-xs" placeholder="e.g. DETECTIVE" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[9px] font-bold uppercase text-muted-foreground">Level (0-100)</label>
                                <input name="level" type="number" defaultValue={editingRole?.level} required className="input-field w-full bg-card border border-border p-2 rounded text-xs" placeholder="0" />
                            </div>
                            <div className="space-y-1">
                                <label className="text-[9px] font-bold uppercase text-muted-foreground">Color Badge</label>
                                <div className="flex items-center gap-2">
                                    <input name="color" type="color" defaultValue={editingRole?.color || "#ffffff"} className="h-9 w-full bg-transparent cursor-pointer rounded overflow-hidden" />
                                </div>
                            </div>
                            <button type="submit" disabled={roleLoading} className="btn-primary !py-2">
                                {roleLoading ? "Saving..." : "Save Role"}
                            </button>
                        </form>
                    </div>
                )}

                {/* Roles Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {systemRoles.map(role => (
                        <div key={role.id} className="card-container p-4 flex flex-col gap-3 group border-l-4 hover:bg-muted/5 transition-colors" style={{ borderLeftColor: role.color }}>
                            <div className="flex justify-between items-start">
                                <div className="flex flex-col">
                                    <span className="text-lg font-black uppercase tracking-tight">{role.name}</span>
                                    <span className="text-[10px] text-muted-foreground font-mono">Level {role.level} Access</span>
                                </div>
                                <div className="flex gap-1">
                                    <button onClick={() => { setEditingRole(role); setShowRoleForm(true) }} className="p-1.5 text-muted-foreground hover:text-primary transition-colors"><Edit size={14} /></button>
                                    <button onClick={() => handleRoleDelete(role.id)} className="p-1.5 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={14} /></button>
                                </div>
                            </div>

                            <div className="border-t border-border pt-3 mt-1">
                                <div className="flex justify-between items-center mb-2">
                                    <span className="text-[9px] font-bold uppercase text-muted-foreground">Permissions</span>
                                    <button
                                        onClick={() => { setPermissionsRole(role); setShowPermissionsModal(true) }}
                                        className="text-[9px] font-bold uppercase text-amber-500 hover:text-amber-400 flex items-center gap-1"
                                    >
                                        <Key size={10} /> Manage
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {JSON.parse(role.permissions).slice(0, 3).map((p: string) => (
                                        <span key={p} className="text-[9px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold uppercase">
                                            {p}
                                        </span>
                                    ))}
                                    {JSON.parse(role.permissions).length > 3 && (
                                        <span className="text-[9px] text-muted-foreground px-1.5 py-0.5">
                                            +{JSON.parse(role.permissions).length - 3} more
                                        </span>
                                    )}
                                    {JSON.parse(role.permissions).length === 0 && <span className="text-[9px] text-muted-foreground italic">None assigned</span>}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </section>


            {/* ================= SEPARATOR ================= */}
            <div className="flex items-center gap-4 py-4">
                <div className="h-px bg-border flex-1"></div>
                <div className="text-muted-foreground/30 text-xs font-black uppercase tracking-widest">
                    Role To Rank Mapping
                </div>
                <div className="h-px bg-border flex-1"></div>
            </div>


            {/* ================= SERVICE RANKS SECTION ================= */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Users size={18} className="text-amber-500" />
                        <h2 className="text-sm font-black uppercase tracking-widest text-foreground">Service Ranks (IC)</h2>
                    </div>
                    <button
                        className={showRankForm ? "btn-secondary text-destructive" : "btn-primary"}
                        onClick={() => { setShowRankForm(!showRankForm); setEditingRank(null) }}
                    >
                        {showRankForm ? <><X size={16} /> Cancel</> : <><Plus size={16} /> Create Rank</>}
                    </button>
                </div>

                {/* Rank Creation Form */}
                {showRankForm && (
                    <div className="card-container p-6 animate-scale-in border-amber-500/20">
                        <form action={handleRankCreate} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="space-y-2 group">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Rank Name</label>
                                    <input name="name" required className="input-field w-full bg-muted/20 border border-border px-4 py-2 rounded text-sm font-bold" placeholder="e.g. Officer II" />
                                </div>
                                <div className="space-y-2 group">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Order Priority</label>
                                    <input name="order" type="number" required defaultValue={10} className="input-field w-full bg-muted/20 border border-border px-4 py-2 rounded text-sm font-mono" />
                                </div>
                                <div className="space-y-2 group">
                                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Default System Role</label>
                                    <select name="systemRoleId" required className="w-full bg-muted/20 border border-border px-4 py-2.5 rounded text-sm font-bold uppercase cursor-pointer">
                                        <option value="">No Default Role</option>
                                        {systemRoles.map(role => (
                                            <option key={role.id} value={role.id}>{role.name} (Lvl {role.level})</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end pt-2">
                                <button type="submit" disabled={rankLoading} className="btn-primary !px-8">
                                    {rankLoading ? "Processing..." : "Create Rank"}
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                {/* Rank Table (Existing Logic) */}
                <div className="card-container overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="data-table">
                            <thead className="data-table-thead">
                                <tr>
                                    <th className="data-table-th">Order</th>
                                    <th className="data-table-th">Rank Designation</th>
                                    <th className="data-table-th">Default System Role</th>
                                    <th className="data-table-th text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {ranks.map(rank => (
                                    <tr key={rank.id} className="data-table-tr group">
                                        {editingRank?.id === rank.id ? (
                                            <td colSpan={4} className="p-0">
                                                <form action={handleRankUpdate} className="bg-muted/10 p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-end animate-fade-in border-l-2 border-amber-500">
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
                                                        <select name="systemRoleId" defaultValue={rank.systemRoleId || ""} className="bg-card border border-border rounded px-2 py-1 text-xs font-bold uppercase">
                                                            <option value="">No Role</option>
                                                            {systemRoles.map(role => (
                                                                <option key={role.id} value={role.id}>{role.name}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                    <div className="flex items-center gap-2 justify-end pb-0.5">
                                                        <button type="button" onClick={() => setEditingRank(null)} className="p-2 text-muted-foreground hover:text-foreground"><X size={14} /></button>
                                                        <button type="submit" className="flex items-center gap-2 px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black uppercase rounded shadow-sm"><Save size={12} /> Save</button>
                                                    </div>
                                                </form>
                                            </td>
                                        ) : (
                                            <>
                                                <td className="data-table-td font-mono text-muted-foreground">{rank.order.toString().padStart(2, '0')}</td>
                                                <td className="data-table-td"><span className="text-small font-black uppercase text-foreground">{rank.name}</span></td>
                                                <td className="data-table-td">
                                                    <span className={`status-badge ${(rank.systemRole?.level || 0) >= 90 ? "status-badge-approved" : "status-badge-draft"}`}>
                                                        {rank.systemRole?.name || "None"}
                                                    </span>
                                                </td>
                                                <td className="data-table-td text-right">
                                                    <div className="flex items-center justify-end gap-2">
                                                        <button onClick={() => setEditingRank(rank)} className="p-2 text-muted-foreground hover:text-amber-500 transition-colors"><Edit size={16} /></button>
                                                        {userAccessLevel >= 90 && (
                                                            <button onClick={() => handleRankDelete(rank.id)} className="p-2 text-muted-foreground hover:text-destructive transition-colors"><Trash2 size={16} /></button>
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
            </section>

            {/* ================= PERMISSIONS MODAL ================= */}
            {showPermissionsModal && permissionsRole && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm animate-fade-in p-4">
                    <div className="bg-card border border-border rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                        <div className="p-6 border-b border-border bg-muted/20 flex justify-between items-center">
                            <div>
                                <h3 className="text-lg font-black uppercase tracking-tight text-foreground">
                                    Permissions: {permissionsRole.name}
                                </h3>
                                <p className="text-xs text-muted-foreground">Manage granular access controls for this system role.</p>
                            </div>
                            <button onClick={() => setShowPermissionsModal(false)} className="text-muted-foreground hover:text-foreground"><X size={20} /></button>
                        </div>

                        <div className="p-6 overflow-y-auto flex-1 bg-background">
                            <PermissionsEditor
                                initialPermissions={JSON.parse(permissionsRole.permissions)}
                                onSave={handlePermissionsSave}
                                onClose={() => setShowPermissionsModal(false)}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

// Sub-component for Permissions Modal Logic
function PermissionsEditor({ initialPermissions, onSave, onClose }: { initialPermissions: string[], onSave: (p: string[]) => void, onClose: () => void }) {
    const [perms, setPerms] = useState<string[]>(initialPermissions)
    const [customPerm, setCustomPerm] = useState("")

    const commonPermissions = [
        "MANAGE_USERS", "VIEW_LOGS", "MANAGE_RANKS",
        "CREATE_REPORTS", "REVIEW_REPORTS", "DELETE_REPORTS",
        "MANAGE_EVIDENCE", "VIEW_CONFIDENTIAL"
    ]

    const togglePerm = (p: string) => {
        if (perms.includes(p)) setPerms(perms.filter(item => item !== p))
        else setPerms([...perms, p])
    }

    const addCustom = () => {
        if (!customPerm) return
        const p = customPerm.toUpperCase().trim()
        if (!perms.includes(p)) setPerms([...perms, p])
        setCustomPerm("")
    }

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {commonPermissions.map(p => (
                    <button
                        key={p}
                        onClick={() => togglePerm(p)}
                        className={`text-xs px-3 py-2 rounded border font-bold uppercase transition-all flex items-center justify-between ${perms.includes(p)
                            ? "bg-amber-500/10 border-amber-500 text-amber-500 shadow-sm"
                            : "bg-muted/30 border-border text-muted-foreground hover:bg-muted/50"
                            }`}
                    >
                        {p.replace("_", " ")}
                        {perms.includes(p) && <Shield size={10} />}
                    </button>
                ))}
            </div>

            <div className="border-t border-border pt-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2 block">Custom Permission Node</label>
                <div className="flex gap-2">
                    <input
                        value={customPerm}
                        onChange={e => setCustomPerm(e.target.value)}
                        className="input-field flex-1 bg-muted/20 border border-border px-3 py-2 rounded text-xs font-mono uppercase"
                        placeholder="e.g. SPECIAL_OP_LEADER"
                        onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addCustom())}
                    />
                    <button onClick={addCustom} className="btn-secondary !py-1 !px-3"><Plus size={14} /></button>
                </div>
            </div>

            <div className="bg-muted/10 p-4 rounded border border-border">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2 block">Active Permissions</label>
                <div className="flex flex-wrap gap-2">
                    {perms.length === 0 && <span className="text-xs text-muted-foreground italic">No permissions set.</span>}
                    {perms.map(p => (
                        <span key={p} className="text-[10px] bg-card border border-border px-2 py-1 rounded font-bold uppercase flex items-center gap-2">
                            {p}
                            <button onClick={() => togglePerm(p)} className="hover:text-destructive"><X size={10} /></button>
                        </span>
                    ))}
                </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <button onClick={onClose} className="btn-secondary">Cancel</button>
                <button onClick={() => onSave(perms)} className="btn-primary !px-6">Save Changes</button>
            </div>
        </div>
    )
}
