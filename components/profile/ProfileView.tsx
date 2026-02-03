import { useState } from "react"
import { useTranslation } from "@/lib/i18n"
import { Shield, BadgeCheck, Phone, Mail, Calendar, Activity, BookOpen, FileText, Briefcase, User2, Check, Copy } from "lucide-react"

interface ProfileViewProps {
    profile: any
    isSelf: boolean
    isAdmin: boolean
}

export default function ProfileView({ profile, isSelf, isAdmin }: ProfileViewProps) {
    const { dict } = useTranslation()
    const [copied, setCopied] = useState(false)

    const handleCopyPhone = () => {
        if (profile.phoneNumber) {
            navigator.clipboard.writeText(profile.phoneNumber)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'Active': return 'text-primary'
            case 'Leave': return 'text-yellow-500'
            case 'Rest': return 'text-orange-500'
            case 'Suspended': return 'text-destructive'
            default: return 'text-muted-foreground'
        }
    }



    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Top Identity Block - Compact */}
            <div className="flex items-center gap-6">
                <div className="relative group shrink-0">
                    <div className="w-24 h-24 bg-muted border-2 border-primary/20 overflow-hidden rounded-lg shadow-2xl transition-transform duration-300 group-hover:scale-105">
                        {profile.avatarUrl ? (
                            <img src={profile.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-primary/5">
                                <User2 size={32} className="text-primary/20" />
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-1.5 flex-1">
                    <div className="flex items-center justify-between">
                        <h1 className="text-2xl font-black uppercase tracking-tighter leading-none text-foreground">{profile.rpName}</h1>
                        <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#0D0F0F] border border-border/50 text-[9px] font-black uppercase tracking-widest ${getStatusColor(profile.status)} shadow-sm`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current shadow-[0_0_8px_currentColor]" />
                            {profile.status}
                        </span>
                    </div>

                    <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[.2em] text-primary/80">
                        <span className="flex items-center gap-1.5 bg-primary/10 px-2 py-1 rounded">
                            <BadgeCheck size={12} /> {profile.badgeNumber}
                        </span>
                        <span className="flex items-center gap-1.5 bg-primary/10 px-2 py-1 rounded">
                            <Shield size={12} /> {profile.rank?.name}
                        </span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                {/* Single Section: Personnel Details */}
                <section className="col-span-1 md:col-span-2 space-y-2">
                    <SectionHeader title="Dane Personalne" />
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-1">
                        <InfoItem
                            label="Telefon"
                            value={profile.phoneNumber}
                            icon={copied ? Check : Phone}
                            onClick={handleCopyPhone}
                            isActionable
                            highlight={copied}
                        />
                        <InfoItem label="Email" value={profile.email} icon={Mail} />
                        <InfoItem label="Data dołączenia" value={new Date(profile.createdAt).toLocaleDateString()} icon={Calendar} />
                    </div>
                </section>

                {/* Section: Activity */}
                <section className="col-span-1 md:col-span-2 space-y-2">
                    <SectionHeader title="Aktywność Operacyjna" />
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[
                            { label: "Raporty napisane", value: profile.stats?.reportsAuthored ?? 0, icon: FileText },
                            { label: "Współautorstwo", value: profile.stats?.reportsCoAuthored ?? 0, icon: BookOpen },
                            { label: "Konfiskaty", value: `${((profile.stats?.confiscatedWeight ?? 0) / 1000).toFixed(2)}kg`, icon: Briefcase },
                            { label: "Zamknięte sprawy", value: profile.stats?.closedCases ?? 0, icon: Activity },
                        ].map((stat, i) => (
                            <div key={i} className="p-3 bg-white/[0.02] border border-white/[0.05] rounded-lg flex flex-col items-center justify-center gap-1.5 group hover:border-primary/20 transition-all text-center">
                                <stat.icon size={14} className="text-primary/30 group-hover:text-primary transition-colors" />
                                <div className="text-lg font-black text-foreground leading-none">{stat.value}</div>
                                <div className="text-[8px] font-black uppercase tracking-widest text-muted-foreground leading-tight">{stat.label}</div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Optional Notes & Certs - Condensed */}
                {(profile.certifications || profile.notes) && (
                    <section className="col-span-1 md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                        {profile.certifications && (
                            <div className="space-y-2">
                                <h4 className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/60 flex items-center gap-2">
                                    <BadgeCheck size={12} /> Certyfikaty
                                </h4>
                                <div className="p-3 bg-white/[0.02] border border-white/[0.05] rounded italic text-[11px] text-muted-foreground/80 leading-relaxed line-clamp-3">
                                    {profile.certifications}
                                </div>
                            </div>
                        )}
                        {profile.notes && (
                            <div className="space-y-2">
                                <h4 className="text-[9px] font-black uppercase tracking-widest text-muted-foreground/60 flex items-center gap-2">
                                    <FileText size={12} /> Notatki
                                </h4>
                                <div className="p-3 bg-white/[0.02] border border-white/[0.05] rounded italic text-[11px] text-muted-foreground/80 leading-relaxed line-clamp-3">
                                    {profile.notes}
                                </div>
                            </div>
                        )}
                    </section>
                )}
            </div>
        </div>
    )
}

const SectionHeader = ({ title }: { title: string }) => (
    <div className="flex items-center gap-4 mb-2">
        <div className="w-1 h-3 bg-primary/40 rounded-full" />
        <h3 className="text-[10px] font-black uppercase tracking-[.2em] text-primary/60 whitespace-nowrap">{title}</h3>
        <div className="h-px w-full bg-gradient-to-r from-primary/10 to-transparent" />
    </div>
)

interface InfoItemProps {
    label: string
    value: string | undefined | null
    icon: React.ElementType
    onClick?: () => void
    isActionable?: boolean
    highlight?: boolean
}

const InfoItem = ({ label, value, icon: Icon, onClick, isActionable, highlight }: InfoItemProps) => (
    <div
        onClick={isActionable ? onClick : undefined}
        className={`flex items-center justify-between py-1.5 border-b border-white/[0.03] last:border-0 group px-2 rounded transition-all ${isActionable ? 'cursor-pointer hover:bg-white/[0.04] active:scale-[0.99] hover:border-primary/20' : 'hover:bg-white/[0.02]'}`}
    >
        <div className="flex items-center gap-2">
            <Icon size={12} className={`${highlight ? 'text-green-500' : 'text-muted-foreground/40 group-hover:text-primary'} transition-colors`} />
            <span className={`text-[9px] font-bold uppercase tracking-widest ${highlight ? 'text-green-500' : 'text-muted-foreground'} transition-colors`}>{label}</span>
        </div>
        <div className="flex items-center gap-2">
            <span className={`text-[10px] font-black uppercase tracking-tight ${highlight ? 'text-green-500' : 'text-foreground'} transition-colors`}>{value || "---"}</span>
            {isActionable && !highlight && <Copy size={10} className="text-muted-foreground/0 group-hover:text-muted-foreground/50 transition-colors" />}
            {highlight && <Check size={10} className="text-green-500" />}
        </div>
    </div>
)
