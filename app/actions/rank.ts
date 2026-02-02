"use server"

import { prisma } from "@/lib/prisma"
import { getServerUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const RankSchema = z.object({
    name: z.string().min(1, "Requirement: Rank designation needed."),
    order: z.number().int().min(0, "Requirement: Hierarchy order cannot be negative."),
    systemRole: z.enum(["GUEST", "MEMBER", "MODERATOR", "ADMIN", "ROOT"])
})

export async function createRank(data: z.infer<typeof RankSchema>) {
    const user = await getServerUser()
    if (!user || user.rank.systemRole !== "ROOT" && user.rank.systemRole !== "ADMIN") {
        return { success: false, error: "Access Denied: Insufficient clearance." }
    }

    // Validation: Only ROOT can assign ADMIN or ROOT roles
    if (user.rank.systemRole !== "ROOT" && (data.systemRole === "ROOT" || data.systemRole === "ADMIN")) {
        return { success: false, error: "Access Denied: High-level classification restricted to Root command." }
    }

    const validation = RankSchema.safeParse(data)

    if (!validation.success) {
        return { success: false, error: validation.error.issues[0].message }
    }

    try {
        await prisma.rank.create({
            data: validation.data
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
    if (!user || user.rank.systemRole !== "ROOT" && user.rank.systemRole !== "ADMIN") {
        return { success: false, error: "Access Denied: Insufficient clearance." }
    }

    // Validation: Only ROOT can assign ADMIN or ROOT roles
    if (user.rank.systemRole !== "ROOT" && (data.systemRole === "ROOT" || data.systemRole === "ADMIN")) {
        return { success: false, error: "Access Denied: High-level classification restricted to Root command." }
    }

    // Validation: Only ROOT can EDIT a rank that is already ADMIN or ROOT
    // This prevents an ADMIN from demoting a customized ROOT rank if we had one
    if (user.rank.systemRole !== "ROOT") {
        const currentRank = await prisma.rank.findUnique({ where: { id } })
        if (currentRank && (currentRank.systemRole === "ROOT" || currentRank.systemRole === "ADMIN")) {
            return { success: false, error: "Access Denied: Modification of High-Command protocols restricted." }
        }
    }

    const validation = RankSchema.safeParse(data)

    if (!validation.success) {
        return { success: false, error: validation.error.issues[0].message }
    }

    try {
        await prisma.rank.update({
            where: { id },
            data: validation.data
        })
        revalidatePath("/dashboard/admin/panel/ranks")
        revalidatePath("/dashboard/admin/panel/users")
        return { success: true }
    } catch (error) {
        return { success: false, error: "System Error: Failed to update rank protocol." }
    }
}

export async function deleteRank(id: string) {
    const user = await getServerUser()
    if (!user || user.rank.systemRole !== "ROOT" && user.rank.systemRole !== "ADMIN") {
        return { success: false, error: "Access Denied: Insufficient clearance." }
    }

    // Validation: Only ROOT can delete a rank that is already ADMIN or ROOT
    if (user.rank.systemRole !== "ROOT") {
        const currentRank = await prisma.rank.findUnique({ where: { id } })
        if (currentRank && (currentRank.systemRole === "ROOT" || currentRank.systemRole === "ADMIN")) {
            return { success: false, error: "Access Denied: Deletion of High-Command protocols restricted." }
        }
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
    } catch (error) {
        return { success: false, error: "System Error: Failed to delete rank protocol." }
    }
}
