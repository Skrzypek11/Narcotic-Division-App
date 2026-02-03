"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerUser } from "@/lib/auth"

export async function getConfiscations() {
    try {
        const data = await prisma.confiscation.findMany({
            where: { status: 'ACTIVE' },
            orderBy: { createdAt: 'desc' },
            include: {
                officer: {
                    select: {
                        rpName: true,
                        badgeNumber: true
                    }
                },
                report: {
                    select: {
                        reportNumber: true,
                        title: true
                    }
                }
            }
        })
        return data
    } catch (error) {
        console.error("Fetch Confiscations Error:", error)
        return []
    }
}

export async function getDeletedConfiscations() {
    const user = await getServerUser()
    if (!user || user.accessLevel < 90) return []

    try {
        const data = await prisma.confiscation.findMany({
            where: { status: 'DELETED' },
            orderBy: { deletedAt: 'desc' },
            include: {
                officer: {
                    select: {
                        rpName: true,
                        badgeNumber: true
                    }
                },
                report: {
                    select: {
                        reportNumber: true,
                        title: true
                    }
                }
            }
        })
        return data
    } catch (error) {
        console.error("Fetch Deleted Confiscations Error:", error)
        return []
    }
}

export async function getUnlinkedConfiscations(search: string) {
    try {
        const data = await prisma.confiscation.findMany({
            where: {
                status: 'ACTIVE',
                reportId: null,
                OR: [
                    { citizenName: { contains: search, mode: 'insensitive' } },
                    { drugType: { contains: search, mode: 'insensitive' } }
                ]
            },
            take: 10,
            include: {
                officer: { select: { rpName: true } }
            },
            orderBy: { createdAt: 'desc' }
        })
        return data
    } catch {
        return []
    }
}

export async function createConfiscation(data: {
    citizenName?: string | null,
    drugType: string,
    quantity: number,
    unit?: string,
    notes?: string | null,
    reportId?: string // Optional link
}) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    try {
        await prisma.confiscation.create({
            data: {
                citizenName: data.citizenName || null,
                drugType: data.drugType,
                quantity: data.quantity,
                // unit field is ignored/removed, handled by frontend conversion now
                notes: data.notes,
                officerId: user.id,
                reportId: data.reportId || null,
                status: 'ACTIVE'
            }
        })

        revalidatePath("/dashboard/confiscations")
        if (data.reportId) revalidatePath(`/dashboard/reports/${data.reportId}/edit`) // Hypothetical path

        return { success: true }
    } catch (error) {
        console.error("Create Confiscation Error:", error)
        return { success: false, error: "Failed to create log" }
    }
}

export async function deleteConfiscation(id: string) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    // Check permissions (Admin or Author?)
    const target = await prisma.confiscation.findUnique({ where: { id } })
    if (!target) return { success: false, error: "Not found" }

    // Admin can delete anyone's. Regular user can't delete anything based on request (only admin/root mentioned for deleting)
    // Wait, request says: "dodamy opcje usuwania konfiskat dla admina" (we add delete option for admin)
    // So regular officers CANNOT delete anymore? Or they still can?
    // "usuń też z wag, lb i oz, zostaw tylko te metryczne czyli kg i g"

    // Assuming ONLY Admin/Root can delete now based on context "usuwania konfiskat dla admina"
    if (!user.isRoot && user.accessLevel < 90) {
        return { success: false, error: "Insufficient permissions" }
    }

    try {
        // Soft Delete
        await prisma.confiscation.update({
            where: { id },
            data: {
                status: 'DELETED',
                deletedAt: new Date()
            }
        })
        revalidatePath("/dashboard/confiscations")
        return { success: true }
    } catch (error) {
        console.error("Delete Error:", error)
        return { success: false, error: "Delete failed" }
    }
}

export async function restoreConfiscation(id: string) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    if (!user.isRoot && user.accessLevel < 90) {
        return { success: false, error: "Insufficient permissions" }
    }

    try {
        await prisma.confiscation.update({
            where: { id },
            data: {
                status: 'ACTIVE',
                deletedAt: null
            }
        })
        revalidatePath("/dashboard/confiscations")
        return { success: true }
    } catch (error) {
        console.error("Restore Error:", error)
        return { success: false, error: "Restore failed" }
    }
}

export async function getSeizureStats() {
    const user = await getServerUser()
    if (!user) return { total: 0, user: 0 }

    try {
        const totalAgg = await prisma.confiscation.aggregate({
            where: { status: 'ACTIVE' },
            _sum: { quantity: true }
        })

        const userAgg = await prisma.confiscation.aggregate({
            where: { officerId: user.id, status: 'ACTIVE' },
            _sum: { quantity: true }
        })

        // Convert grams to kg
        const totalKg = (totalAgg._sum.quantity || 0) / 1000
        const userKg = (userAgg._sum.quantity || 0) / 1000

        return { total: totalKg, user: userKg }
    } catch (error) {
        console.error("Stats Error:", error)
        return { total: 0, user: 0 }
    }
}

export async function getDrugTypes() {
    try {
        const types = await prisma.drugType.findMany({
            orderBy: { name: 'asc' },
            select: { name: true } // We only need names for the list
        })
        return types.map(t => t.name)
    } catch (error) {
        console.error("Fetch Drug Types Error:", error)
        return []
    }
}
