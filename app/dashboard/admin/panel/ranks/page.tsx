"use server"

import { prisma } from "@/lib/prisma"
import { getServerUser } from "@/lib/auth"
import RankManagement from "./RankManagement"
import { notFound, redirect } from "next/navigation"

export default async function RanksPage() {
    const user = await getServerUser()

    if (!user) {
        redirect("/auth/login")
    }

    if (user.accessLevel < 90 && !user.isRoot) {
        return notFound()
    }

    const [ranks, systemRoles] = await Promise.all([
        prisma.rank.findMany({
            include: { systemRole: true },
            orderBy: { order: "desc" }
        }),
        prisma.systemRole.findMany({ orderBy: { level: 'asc' } })
    ])

    return (
        <RankManagement
            ranks={ranks}
            systemRoles={systemRoles}
            isRoot={user.isRoot}
            userAccessLevel={user.accessLevel}
        />
    )
}
