"use server"

import { prisma } from "@/lib/prisma"
import { getServerUser } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function getSystemRoles() {
    const user = await getServerUser()
    if (!user) return []
    // Only allow viewing roles if authenticated (add stricter checks if needed)
    return prisma.systemRole.findMany({ orderBy: { level: 'asc' } })
}

export async function createSystemRole(formData: FormData) {
    const user = await getServerUser()
    if (!user?.isRoot && (user?.accessLevel || 0) < 90) return { success: false, error: "Unauthorized" }

    const name = formData.get("name") as string
    const level = parseInt(formData.get("level") as string)
    const color = formData.get("color") as string
    const permissions = formData.get("permissions") as string // JSON string

    try {
        await prisma.systemRole.create({
            data: { name, level, color, permissions }
        })
        revalidatePath("/dashboard/admin/panel/roles")
        return { success: true }
    } catch (e) {
        console.error("Create Role Error:", e)
        return { success: false, error: "Failed to create role" }
    }
}

export async function updateSystemRole(id: string, formData: FormData) {
    const user = await getServerUser()
    if (!user?.isRoot && (user?.accessLevel || 0) < 90) return { success: false, error: "Unauthorized" }

    const name = formData.get("name") as string
    const level = parseInt(formData.get("level") as string)
    const color = formData.get("color") as string
    const permissions = formData.get("permissions") as string

    try {
        await prisma.systemRole.update({
            where: { id },
            data: { name, level, color, permissions }
        })
        revalidatePath("/dashboard/admin/panel/roles")
        return { success: true }
    } catch (e) {
        console.error("Update Role Error:", e)
        return { success: false, error: "Failed to update role" }
    }
}

export async function deleteSystemRole(id: string) {
    const user = await getServerUser()
    if (!user?.isRoot && (user?.accessLevel || 0) < 90) return { success: false, error: "Unauthorized" }

    try {
        await prisma.systemRole.delete({ where: { id } })
        revalidatePath("/dashboard/admin/panel/ranks")
        return { success: true }
    } catch (e) {
        console.error("Delete Role Error:", e)
        return { success: false, error: "Cannot delete role (likely in use)" }
    }
}
