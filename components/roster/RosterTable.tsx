"use client"

import { useState, useMemo } from "react"
import { useTranslation } from "@/lib/i18n"
import { useProfileStore } from "@/lib/store/profile"
import { Search, ChevronDown, ChevronUp, Phone, BadgeCheck, Shield, Star } from "lucide-react"

interface User {
    id: string;
    rpName: string;
    badgeNumber: string;
    phoneNumber?: string | null;
    avatarUrl?: string | null;
    status: string;
    rank: {
        name: string;
        order: number;
    }
}

interface RosterTableProps {
    users: User[];
}

type SortField = 'name' | 'badge' | 'rank';
type SortOrder = 'asc' | 'desc';

export default function RosterTable({ users }: RosterTableProps) {
    const { dict } = useTranslation()
    const { openProfile } = useProfileStore()
    const [searchQuery, setSearchQuery] = useState("")
    const [statusFilter, setStatusFilter] = useState("All")
    const [sortField, setSortField] = useState<SortField>('rank')
    const [sortOrder, setSortOrder] = useState<SortOrder>('desc')

    // UI States
    const [isStatusOpen, setIsStatusOpen] = useState(false)
    const [copiedPhone, setCopiedPhone] = useState<string | null>(null)

    const getInitials = (name: string) => {
        const parts = name.split(" ")
        if (parts.length >= 2) {
            return (parts[0][0] + parts[1][0]).toUpperCase()
        }
        return name[0]?.toUpperCase() || "?"
    }

    const getAvatarColor = (name: string) => {
        let hash = 0
        for (let i = 0; i < name.length; i++) {
            hash = name.charCodeAt(i) + ((hash << 5) - hash)
        }
        const c = (hash & 0x00FFFFFF).toString(16).toUpperCase()
        return "#" + "00000".substring(0, 6 - c.length) + c
    }

    const handleCopyPhone = (e: React.MouseEvent, phone: string) => {
        e.stopPropagation()
        navigator.clipboard.writeText(phone)
        setCopiedPhone(phone)
        setTimeout(() => setCopiedPhone(null), 2000)
    }

    const filteredUsers = useMemo(() => {
        return users
            .filter(user => {
                const matchesSearch =
                    user.rpName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    user.badgeNumber.includes(searchQuery)
                const matchesStatus = statusFilter === "All" || user.status === statusFilter
                return matchesSearch && matchesStatus
            })
            .sort((a, b) => {
                let comparison = 0
                if (sortField === 'name') {
                    comparison = a.rpName.localeCompare(b.rpName)
                } else if (sortField === 'badge') {
                    comparison = parseInt(a.badgeNumber) - parseInt(b.badgeNumber)
                } else if (sortField === 'rank') {
                    comparison = a.rank.order - b.rank.order
                }
                return sortOrder === 'asc' ? comparison : -comparison
            })
    }, [users, searchQuery, statusFilter, sortField, sortOrder])

    const handleSort = (field: SortField) => {
        if (sortField === field) {
            setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
        } else {
            setSortField(field)
            setSortOrder('asc')
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Active': return '#22c55e' // Green
            case 'Standby': return '#ef4444' // Red (Spoczynek)
            case 'Leave': return '#eab308' // Yellow (Urlop)
            case 'Suspended': return '#000000' // Black
            default: return 'var(--muted-foreground)'
        }
    }

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'Active': return dict.roster.status_types.active
            case 'Standby': return dict.roster.status_types.standby
            case 'Leave': return dict.roster.status_types.leave
            case 'Suspended': return dict.roster.status_types.suspended
            default: return status
        }
    }

    return (
        <div className="space-y-4">
            {/* Desktop Table */}
            <div className="card-container hidden md:block min-h-[400px]">
                <div className="overflow-visible">
                    <table className="w-full caption-bottom text-sm border-separate border-spacing-y-2">
                        <thead className="[&_tr]:border-b">
                            <tr className="border-b border-border transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground w-[80px]">
                                    {dict.roster.table.avatar}
                                </th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                                    <div className="flex items-center gap-2">
                                        <div className="relative flex-1 max-w-[200px]">
                                            <Search className="absolute left-0 top-1/2 -translate-y-1/2 text-muted-foreground w-3.5 h-3.5" />
                                            <input
                                                type="text"
                                                placeholder={dict.roster.search_placeholder}
                                                value={searchQuery}
                                                onChange={(e) => setSearchQuery(e.target.value)}
                                                className="w-full bg-transparent border-none p-0 pl-6 text-xs font-bold uppercase tracking-wider placeholder:text-muted-foreground/50 focus:outline-none focus:ring-0"
                                            />
                                        </div>
                                    </div>
                                </th>
                                <th
                                    className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer hover:text-primary transition-colors"
                                    onClick={() => handleSort('badge')}
                                >
                                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold">
                                        {dict.roster.table.badge} {sortField === 'badge' && (sortOrder === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                                    </div>
                                </th>
                                <th
                                    className="h-12 px-4 text-left align-middle font-medium text-muted-foreground cursor-pointer hover:text-primary transition-colors"
                                    onClick={() => handleSort('rank')}
                                >
                                    <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold">
                                        {dict.roster.table.rank} {sortField === 'rank' && (sortOrder === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}
                                    </div>
                                </th>
                                <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">
                                    <span className="text-[10px] uppercase tracking-widest font-bold">{dict.roster.table.contact}</span>
                                </th>
                                <th className="h-12 px-4 text-right align-middle font-medium text-muted-foreground relative">
                                    <div
                                        className="flex items-center justify-end gap-2 cursor-pointer hover:text-primary transition-colors text-[10px] uppercase tracking-widest font-bold"
                                        onClick={() => setIsStatusOpen(!isStatusOpen)}
                                    >
                                        {statusFilter === 'All' ? dict.roster.status_filter : getStatusLabel(statusFilter)}
                                        <ChevronDown size={12} className={`transition-transform duration-200 ${isStatusOpen ? 'rotate-180' : ''}`} />
                                    </div>

                                    {/* Custom Dropdown */}
                                    {isStatusOpen && (
                                        <>
                                            <div
                                                className="fixed inset-0 z-40"
                                                onClick={() => setIsStatusOpen(false)}
                                            />
                                            <div className="absolute right-0 top-full mt-2 w-48 bg-card border border-border rounded-md shadow-xl z-50 py-1 animate-in fade-in zoom-in-95 duration-200">
                                                <div
                                                    className={`px-4 py-2 text-[10px] uppercase tracking-wider font-bold cursor-pointer hover:bg-muted transition-colors ${statusFilter === 'All' ? 'text-primary' : 'text-foreground'}`}
                                                    onClick={() => { setStatusFilter('All'); setIsStatusOpen(false); }}
                                                >
                                                    {dict.roster.status_types.all}
                                                </div>
                                                <div className="h-px bg-border my-1" />
                                                {['Active', 'Standby', 'Leave', 'Suspended'].map((status) => (
                                                    <div
                                                        key={status}
                                                        className={`px-4 py-2 text-[10px] uppercase tracking-wider font-bold cursor-pointer hover:bg-muted transition-colors flex items-center justify-between`}
                                                        style={{ color: statusFilter === status ? getStatusColor(status) : undefined }}
                                                        onClick={() => { setStatusFilter(status); setIsStatusOpen(false); }}
                                                    >
                                                        <span>{getStatusLabel(status).split(' / ')[0]}</span>
                                                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: getStatusColor(status) }} />
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </th>
                            </tr>
                        </thead>
                        <tbody className="space-y-4">
                            {filteredUsers.length > 0 ? (
                                filteredUsers.map(user => (
                                    <tr
                                        key={user.id}
                                        className="group bg-card hover:bg-muted/30 transition-all cursor-pointer shadow-sm border border-primary/20 hover:border-primary/50 last:border-b-primary/20 rounded-md relative"
                                        onClick={() => openProfile(user.id)}
                                    >
                                        <td className="p-3 first:rounded-l-md last:rounded-r-md border-y border-l border-primary/20 group-hover:border-primary/50 my-2">
                                            {user.avatarUrl ? (
                                                <img src={user.avatarUrl} className="w-10 h-10 object-cover rounded-md border border-primary/30 shadow-sm group-hover:scale-105 transition-transform" alt="" />
                                            ) : (
                                                <div
                                                    className="w-10 h-10 flex items-center justify-center rounded-md border border-border text-xs font-black text-foreground shadow-sm group-hover:scale-105 transition-transform"
                                                    style={{ backgroundColor: getAvatarColor(user.rpName) + "20" }}
                                                >
                                                    {getInitials(user.rpName)}
                                                </div>
                                            )}
                                        </td>
                                        <td className="p-3 border-y border-primary/20 group-hover:border-primary/50">
                                            <div className="flex flex-col">
                                                <span className="text-sm font-bold uppercase tracking-tight text-foreground group-hover:text-primary transition-colors">{user.rpName}</span>
                                            </div>
                                        </td>
                                        <td className="p-3 border-y border-primary/20 group-hover:border-primary/50">
                                            <div className="flex items-center gap-2 text-mono-data text-primary/80 font-bold bg-primary/5 w-fit px-2 py-1 rounded text-xs">
                                                <Shield size={12} /> {user.badgeNumber}
                                            </div>
                                        </td>
                                        <td className="p-3 border-y border-primary/20 group-hover:border-primary/50">
                                            <div className="flex items-center gap-2 text-[10px] font-black uppercase text-muted-foreground tracking-wider">
                                                <Star size={12} /> {user.rank.name}
                                            </div>
                                        </td>
                                        <td className="p-3 border-y border-primary/20 group-hover:border-primary/50">
                                            <div
                                                className="flex items-center gap-2 text-xs font-mono font-medium text-foreground hover:text-primary transition-colors w-fit px-2 py-1 rounded hover:bg-primary/10"
                                                onClick={(e) => user.phoneNumber && handleCopyPhone(e, user.phoneNumber)}
                                            >
                                                {user.phoneNumber ? (
                                                    <>
                                                        {copiedPhone === user.phoneNumber ? <BadgeCheck size={12} className="text-green-500" /> : <Phone size={12} />}
                                                        {user.phoneNumber}
                                                    </>
                                                ) : (
                                                    <span className="text-muted-foreground/50">-</span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="p-3 border-y border-r border-primary/20 group-hover:border-primary/50 first:rounded-l-md last:rounded-r-md text-right">
                                            <div className="flex items-center justify-end gap-2">
                                                <span
                                                    className="px-2 py-1 rounded text-[9px] font-black uppercase tracking-widest border"
                                                    style={user.status === 'Suspended' ? {
                                                        borderColor: '#333',
                                                        backgroundColor: '#000',
                                                        color: '#fff'
                                                    } : {
                                                        borderColor: `${getStatusColor(user.status)}40`,
                                                        backgroundColor: `${getStatusColor(user.status)}10`,
                                                        color: getStatusColor(user.status)
                                                    }}
                                                >
                                                    {user.status === 'Active' ? dict.roster.status_types.active.split(' / ')[0] :
                                                        user.status === 'Standby' ? dict.roster.status_types.standby :
                                                            user.status === 'Leave' ? dict.roster.status_types.leave :
                                                                user.status === 'Suspended' ? dict.roster.status_types.suspended : user.status}
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={6} className="p-12 text-center text-small text-muted-foreground uppercase tracking-[0.2em] font-black italic">
                                        {dict.roster.no_results}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Mobile Card View (Updated for consistency) */}
            <div className="md:hidden space-y-4">
                <div className="relative mb-4">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                    <input
                        type="text"
                        placeholder={dict.roster.search_placeholder}
                        className="w-full bg-card border border-border rounded-md px-10 py-3 text-sm font-medium text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors shadow-sm"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                {filteredUsers.length > 0 ? (
                    filteredUsers.map(user => (
                        <div
                            key={user.id}
                            onClick={() => openProfile(user.id)}
                            className="bg-card border border-border rounded-lg p-5 shadow-sm active:scale-[0.98] transition-all relative overflow-hidden"
                        >
                            <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-4">
                                    <div className="relative">
                                        {user.avatarUrl ? (
                                            <img src={user.avatarUrl} className="w-12 h-12 object-cover rounded-md border border-border" alt="" />
                                        ) : (
                                            <div
                                                className="w-12 h-12 flex items-center justify-center rounded-md border border-border text-sm font-black text-foreground"
                                                style={{ backgroundColor: getAvatarColor(user.rpName) + "20" }}
                                            >
                                                {getInitials(user.rpName)}
                                            </div>
                                        )}
                                        <div
                                            className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-card"
                                            style={{ backgroundColor: getStatusColor(user.status) }}
                                        />
                                    </div>
                                    <div>
                                        <h3 className="text-small font-black uppercase tracking-tight text-foreground leading-none mb-1.5">{user.rpName}</h3>
                                        <div className="flex items-center gap-2">
                                            <div className="flex items-center gap-1.5 text-primary/90 font-mono text-[11px] font-bold bg-primary/10 px-1.5 py-0.5 rounded">
                                                <Shield size={10} /> {user.badgeNumber}
                                            </div>
                                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                                <Star size={10} /> {user.rank.name}
                                            </div>
                                        </div>

                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4 border-t border-border/50 pt-3">
                                <div className="space-y-1">
                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest block">Status</span>
                                    <span className={`text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 px-2 py-1 rounded ${user.status === 'Suspended' ? 'bg-black text-white border border-[#333]' : ''}`} style={user.status !== 'Suspended' ? { color: getStatusColor(user.status) } : {}}>
                                        {user.status === 'Active' ? dict.roster.status_types.active.split(' / ')[0] :
                                            user.status === 'Standby' ? dict.roster.status_types.standby :
                                                user.status === 'Leave' ? dict.roster.status_types.leave :
                                                    user.status === 'Suspended' ? dict.roster.status_types.suspended : user.status}
                                    </span>
                                </div>
                                <div className="space-y-1 text-right">
                                    <span className="text-[9px] font-black text-muted-foreground uppercase tracking-widest block">Contact</span>
                                    <div
                                        className="flex items-center justify-end gap-1.5 text-[11px] font-mono font-bold text-foreground"
                                        onClick={(e) => user.phoneNumber && handleCopyPhone(e, user.phoneNumber)}
                                    >
                                        {user.phoneNumber ? (
                                            <><Phone size={10} className="text-primary" /> {user.phoneNumber}</>
                                        ) : (
                                            <span className="text-muted-foreground/50">-</span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="p-12 text-center text-small text-muted-foreground uppercase tracking-[0.2em] font-black italic bg-muted/10 rounded-lg border border-border border-dashed">
                        {dict.roster.no_results}
                    </div>
                )}
            </div>

            <div className="text-[10px] text-muted-foreground uppercase font-semibold tracking-widest text-right">
                {dict.roster.entries_info.replace('{count}', filteredUsers.length.toString()).replace('{total}', users.length.toString())}
            </div>
        </div >
    )
}
