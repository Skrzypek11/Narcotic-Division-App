"use server"

import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import bcrypt from "bcryptjs"
import { revalidatePath } from "next/cache"
import { getServerUser } from "@/lib/auth"

export async function createUser(formData: FormData) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    // user from getServerUser() already has flattened permissions
    const isAdmin = (user.accessLevel >= 90) || user.isRoot
    const isRoot = user.isRoot
    if (!isAdmin) return { success: false, error: "Administrative privileges required" }

    const email = formData.get("email") as string
    const password = formData.get("password") as string
    const rpName = formData.get("rpName") as string
    const badgeNumber = formData.get("badgeNumber") as string
    const rankId = formData.get("rankId") as string
    const phoneNumber = formData.get("phoneNumber") as string
    const systemRoleId = formData.get("systemRoleId") as string

    if (!email || !password || !rpName || !rankId) {
        return { success: false, error: "Missing required fields" }
    }

    // Security Check: Prevent ADMIN from assigning ROOT or ADMIN role (Level 90+)
    if (!isRoot) {
        const targetRank = await prisma.rank.findUnique({
            where: { id: rankId },
            include: { systemRole: true }
        })

        // If rank implies high permissions
        if (targetRank?.systemRole && targetRank.systemRole.level >= 90) {
            return { success: false, error: "Insufficient privileges to assign elevated roles (ROOT/ADMIN)" }
        }
    }

    const hashedPassword = await bcrypt.hash(password, 10)

    try {
        await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                rpName,
                badgeNumber,
                rankId,
                phoneNumber,
                systemRoleId: systemRoleId || undefined, // If not provided, will be null (guest/default)
                avatarUrl: `https://ui-avatars.com/api/?name=${rpName}&background=0D8ABC&color=fff`
            }
        })
        revalidatePath("/admin/users")
        return { success: true }
    } catch (e) {
        console.error("Create User Error:", e)
        return { success: false, error: "Failed to create user. Email or Badge might be duplicate." }
    }
}

export async function deleteUser(id: string) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    // Prevent self-delete
    if (user.id === id) return { success: false, error: "Cannot delete yourself" }

    try {
        const target = await prisma.user.findUnique({
            where: { id },
            include: { rank: { include: { systemRole: true } } }
        })
        if (!target) return { success: false, error: "User not found" }

        // Root can delete anyone
        if (user.isRoot) {
            await prisma.user.delete({ where: { id } })
            revalidatePath("/admin/users")
            return { success: true }
        }

        // Admin (90+) logic
        const accessLevel = user.accessLevel
        if (accessLevel >= 90) {
            // Can only delete if target level is lower
            // Safely handle missing systemRole (defaults to 0)
            const targetLevel = target.rank?.systemRole?.level || 0

            // Cannot delete other admins (>=90)
            if (targetLevel >= 90) {
                return { success: false, error: "Cannot delete other Administrators" }
            }
            // Cannot delete someone with equal or higher level (e.g. if we have granular admin levels)
            if (targetLevel >= accessLevel) {
                return { success: false, error: "Insufficient privileges to delete this user" }
            }

            await prisma.user.delete({ where: { id } })
            revalidatePath("/admin/users")
            return { success: true }
        }

        return { success: false, error: "Administrative privileges required" }
    } catch (error) {
        console.error("Delete User Error:", error)
        return { success: false, error: "Failed to delete user" }
    }
}

export async function getUsers() {
    const user = await getServerUser()
    if (!user) return []

    return prisma.user.findMany({
        include: {
            rank: { include: { systemRole: true } },
            systemRole: true
        },
        orderBy: { rank: { order: 'desc' } }
    })
}

export async function getRanks() {
    const user = await getServerUser()
    if (!user) return []

    return prisma.rank.findMany({
        orderBy: { order: 'desc' }
    })
}

export async function getOfficerProfile(userId: string) {
    const sessionUser = await getServerUser()
    if (!sessionUser) return null

    try {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: { rank: true }
        })

        if (!user) return null

        // Get stats using Prisma Client instead of raw SQL
        const [reportsAuthored, reportsCoAuthored, confiscatedGrams, closedCases] = await Promise.all([
            prisma.report.count({ where: { authorId: userId } }),
            prisma.report.count({ where: { coAuthors: { some: { id: userId } } } }),
            prisma.confiscation.aggregate({
                where: { officerId: userId, status: 'ACTIVE' },
                _sum: { quantity: true }
            }),
            prisma.caseModel.count({ where: { leadInvestigatorId: userId, status: 'CLOSED' } }),
        ])

        return {
            ...user,
            stats: {
                reportsAuthored,
                reportsCoAuthored,
                confiscatedWeight: confiscatedGrams._sum.quantity || 0,
                closedCases,
            }
        }
    } catch (error) {
        console.error("Fetch Profile Error:", error)
        return null
    }
}

interface ProfileUpdateData {
    firstName?: string
    lastName?: string
    badgeNumber?: string
    rankId?: string
    phoneNumber?: string
    email?: string
    status?: string
    unitAssignment?: string
    notes?: string
    avatarUrl?: string
    isRoot?: boolean
    systemRoleId?: string
}

export async function updateOfficerProfile(userId: string, data: ProfileUpdateData) {
    const sessionUser = await getServerUser()
    if (!sessionUser) return { success: false, error: "Unauthorized" }

    // Check permissions using the helper/session
    // We trust sessionUser has the correct flat structure from auth.ts
    const canManageUsers = sessionUser.isRoot || (sessionUser.permissions && sessionUser.permissions.includes("MANAGE_USERS")) || sessionUser.accessLevel >= 90
    const isRoot = sessionUser.isRoot
    const isSelf = sessionUser.id === userId

    if (!canManageUsers && !isSelf) {
        return { success: false, error: "Unauthorized modification attempt" }
    }

    try {
        // Validation: If changing role, verify permissions
        if (data.systemRoleId && canManageUsers) {
            if (!isRoot) {
                const targetRole = await prisma.systemRole.findUnique({ where: { id: data.systemRoleId } })
                if (targetRole && targetRole.level >= sessionUser.accessLevel) {
                    return { success: false, error: "Cannot assign a role equal to or higher than your own." }
                }
            }
        }

        // If not admin, restrict which fields can be updated
        // Use UncheckedUpdateInput to allow setting rankId directly
        const updateData: Prisma.UserUncheckedUpdateInput = canManageUsers ? {
            firstName: data.firstName,
            lastName: data.lastName,
            rpName: `${data.firstName || ''} ${data.lastName || ''}`.trim() || undefined,
            badgeNumber: data.badgeNumber,
            rankId: data.rankId,
            phoneNumber: data.phoneNumber,
            email: data.email,
            status: data.status,
            unitAssignment: data.unitAssignment,
            notes: data.notes,
            avatarUrl: data.avatarUrl,
            // Only ROOT can change these sensitive permissions
            isRoot: isRoot ? data.isRoot : undefined,
            systemRoleId: canManageUsers ? (data.systemRoleId || null) : undefined,
        } : {
            // Limited fields for self-update
            phoneNumber: data.phoneNumber,
            avatarUrl: data.avatarUrl,
            email: data.email, // Allowed
            notes: data.notes, // Allowed
            // Status: allow update but PREVENT setting 'Suspended' if not admin
            status: data.status === 'Suspended' ? undefined : data.status,
        }

        await prisma.user.update({
            where: { id: userId },
            data: updateData
        })
        revalidatePath("/")
        revalidatePath("/dashboard/roster")
        return { success: true }
    } catch (e) {
        console.error("Update Profile Error:", e)
        return { success: false, error: "Failed to update profile." }
    }
}
