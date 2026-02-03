"use server"

import { prisma } from "@/lib/prisma"
import { getServerUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const RankSchema = z.object({
    name: z.string().min(1, "Requirement: Rank designation needed."),
    order: z.number().int().min(0, "Requirement: Hierarchy order cannot be negative."),
    systemRoleId: z.string().optional()
})

export async function createRank(data: z.infer<typeof RankSchema>) {
    const user = await getServerUser()
    if (!user || (user.accessLevel < 90 && !user.isRoot)) {
        return { success: false, error: "Access Denied: Insufficient clearance." }
    }

    const validation = RankSchema.safeParse(data)

    if (!validation.success) {
        return { success: false, error: validation.error.issues[0].message }
    }

    try {
        await prisma.rank.create({
            data: {
                name: validation.data.name,
                order: validation.data.order,
                systemRoleId: validation.data.systemRoleId || null
            }
        })
        revalidatePath("/dashboard/admin/panel/ranks")
        // Also revalidate user edits since ranks are used there
        revalidatePath("/dashboard/admin/panel/users")
        return { success: true }
    } catch (error) {
        console.error("Rank creation error:", error)
        return { success: false, error: "System Error: Failed to register rank protocol." }
    }
}

export async function updateRank(id: string, data: z.infer<typeof RankSchema>) {
    const user = await getServerUser()
    // Admin (90) or Root
    if (!user || (user.accessLevel < 90 && !user.isRoot)) {
        return { success: false, error: "Access Denied: Insufficient clearance." }
    }

    const validation = RankSchema.safeParse(data)

    if (!validation.success) {
        return { success: false, error: validation.error.issues[0].message }
    }

    try {
        await prisma.rank.update({
            where: { id },
            data: {
                name: validation.data.name,
                order: validation.data.order,
                systemRoleId: validation.data.systemRoleId || null
            }
        })
        revalidatePath("/dashboard/admin/panel/ranks")
        revalidatePath("/dashboard/admin/panel/users")
        return { success: true }
    } catch {
        return { success: false, error: "System Error: Failed to update rank protocol." }
    }
}

export async function deleteRank(id: string) {
    const user = await getServerUser()
    if (!user || user.accessLevel < 90) { // Should be Root ideally to delete structure, but Admin ok
        return { success: false, error: "Access Denied: Insufficient clearance." }
    }

    try {
        // Check for assigned users first
        const count = await prisma.user.count({ where: { rankId: id } })
        if (count > 0) {
            return { success: false, error: `Protocol Active: ${count} agents assigned to this rank. Reassign them first.` }
        }

        await prisma.rank.delete({ where: { id } })
        revalidatePath("/dashboard/admin/panel/ranks")
        revalidatePath("/dashboard/admin/panel/users")
        return { success: true }
    } catch {
        return { success: false, error: "System Error: Failed to delete rank protocol." }
    }
}
