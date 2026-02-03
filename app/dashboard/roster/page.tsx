"use client"

import { useState, useEffect } from "react"
import { getUsers } from "@/app/actions/user"
import RosterTable from "@/components/roster/RosterTable"
import { PageHeader } from "@/components/dashboard/PageHeader"
import { useTranslation } from "@/lib/i18n"
import { Users } from "lucide-react"

export default function RosterPage() {
    const { dict } = useTranslation()
    const [users, setUsers] = useState([])

    useEffect(() => {
        getUsers().then(data => setUsers(data as any))
    }, [])

    return (
        <div className="animate-fade-in space-y-6 pb-12">
            <PageHeader
                title={dict.roster.title}
                description={dict.roster.subtitle}
                icon={Users}
                breadcrumbs={
                    <>
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-primary/70">
                            {dict.sidebar.operations}
                        </span>
                        <span className="text-border">/</span>
                        <span className="text-[10px] uppercase tracking-[0.2em] font-black text-foreground">
                            {dict.roster.title}
                        </span>
                    </>
                }
            />

            <RosterTable users={users} />
        </div>
    )
}
