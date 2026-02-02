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

    if (user.rank.systemRole !== "ROOT" && user.rank.systemRole !== "ADMIN") {
        return notFound()
    }

    const ranks = await prisma.rank.findMany({
        orderBy: { order: "desc" }
    })

    return (
        <RankManagement
            ranks={ranks}
            isRoot={user.isRoot}
            userRole={user.rank.systemRole}
        />
    )
}
