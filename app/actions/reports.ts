"use server"

import { prisma } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { getServerUser } from "@/lib/auth"

export async function getReports() {
    const user = await getServerUser()
    if (!user) return []

    try {
        const reports = await prisma.report.findMany({
            where: {
                OR: [
                    { status: { not: 'DRAFT' } },
                    { authorId: user.id },
                    { coAuthors: { some: { id: user.id } } }
                ]
            },
            include: {
                author: {
                    select: { id: true, rpName: true }
                },
                coAuthors: {
                    select: { id: true, rpName: true }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return reports.map(r => ({
            ...r,
            authorName: r.author.rpName,
            coAuthorNames: r.coAuthors.map(ca => ca.rpName)
        }))
    } catch (error) {
        console.error("Fetch Reports Error:", error)
        return []
    }
}

export async function getReportById(id: string) {
    const user = await getServerUser()
    if (!user) return null

    try {
        const report = await prisma.report.findUnique({
            where: { id },
            include: {
                author: true,
                coAuthors: true,
                reviewer: true,
                cases: true,
                confiscations: { include: { officer: true } }
            }
        })

        if (!report) return null

        // Security Check: Only author, co-author or admin can see drafts
        const isAdmin = (user.accessLevel >= 90) || user.isRoot
        if (report.status === 'DRAFT' && !isAdmin) {
            const isAuthor = report.authorId === user.id
            const isCoAuthor = report.coAuthors.some(ca => ca.id === user.id)
            if (!isAuthor && !isCoAuthor) return null
        }

        return report
    } catch (error) {
        console.error("Fetch Report Error:", error)
        return null
    }
}

export async function createReport(data: {
    title: string;
    content?: string;
    mapData?: Prisma.InputJsonValue;
    legend?: Prisma.InputJsonValue;
    evidence?: Prisma.InputJsonValue;
    confiscationIds?: string[];
}) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    try {
        const report = await prisma.report.create({
            data: {
                title: data.title,
                authorId: user.id,
                content: data.content,
                mapData: data.mapData || { markers: [], shapes: [] },
                legend: data.legend || {},
                evidence: data.evidence || { photo: [], video: [] },
                status: 'DRAFT',
            }
        })

        if (data.confiscationIds && data.confiscationIds.length > 0) {
            await prisma.confiscation.updateMany({
                where: { id: { in: data.confiscationIds } },
                data: { reportId: report.id }
            })
        }

        revalidatePath("/dashboard/reports")
        return { success: true, report }
    } catch (error) {
        console.error("Create Report Error:", error)
        return { success: false, error: "Failed to create report" }
    }
}

export async function updateReport(id: string, updates: Prisma.ReportUncheckedUpdateInput & { confiscationIds?: string[] }) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    try {
        const report = await prisma.report.findUnique({
            where: { id },
            include: { coAuthors: true }
        })

        if (!report) return { success: false, error: "Report not found" }

        const isAdmin = (user.accessLevel >= 90) || user.isRoot
        const isAuthor = report.authorId === user.id
        const isCoAuthor = report.coAuthors.some(ca => ca.id === user.id)

        if (!isAdmin && !isAuthor && !isCoAuthor) {
            return { success: false, error: "Unauthorized modification attempt" }
        }

        const { confiscationIds, ...reportData } = updates

        await prisma.report.update({
            where: { id },
            data: reportData
        })

        if (confiscationIds && Array.isArray(confiscationIds)) {
            // First unlink all (optional, but ensures sync) or just add new ones? 
            // Better to just link provided ones for now to avoid accidental unlinks unless we send full state
            // Let's assume we send new additions, or we handle unlinking separately. 
            // But for full sync behavior:
            // 1. Unlink all from this report (reset to null)
            // 2. Link new list
            // However, that might be too aggressive if we don't load all first.
            // Let's stick to "Link provided IDs"
            if (confiscationIds.length > 0) {
                await prisma.confiscation.updateMany({
                    where: { id: { in: confiscationIds } },
                    data: { reportId: id }
                })
            }
        }

        revalidatePath(`/dashboard/reports/${id}`)
        revalidatePath("/dashboard/reports")
        return { success: true }
    } catch (error) {
        console.error("Update Report Error:", error)
        return { success: false, error: "Failed to update report" }
    }
}

export async function submitReport(id: string) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    try {
        const report = await prisma.report.findUnique({
            where: { id },
            include: { coAuthors: true }
        })

        if (!report) return { success: false, error: "Report not found" }

        const isAdmin = (user.accessLevel >= 90) || user.isRoot
        const isAuthor = report.authorId === user.id
        const isCoAuthor = report.coAuthors.some(ca => ca.id === user.id)

        if (!isAdmin && !isAuthor && !isCoAuthor) {
            return { success: false, error: "Unauthorized submission attempt" }
        }

        let reportNumber = report.reportNumber
        if (!reportNumber) {
            const now = new Date()
            const year = now.getFullYear().toString().slice(-2)
            const month = (now.getMonth() + 1).toString().padStart(2, "0")

            // ATOMIC NUMBERING STRATEGY
            // Use a transaction to ensure unique, increasing numbers
            const result = await prisma.$transaction(async (tx) => {
                // Get or create sequence
                let seq = await tx.reportSequence.findUnique({ where: { id: 'default' } })
                if (!seq) {
                    // Initialize if missing. Try to be smart about starting point.
                    const lastReport = await tx.report.findFirst({
                        where: { reportNumber: { not: null } },
                        orderBy: { reportNumber: 'desc' }
                    })
                    let startVal = 0
                    if (lastReport && lastReport.reportNumber) {
                        const parts = lastReport.reportNumber.split('-')
                        if (parts.length === 3) {
                            startVal = parseInt(parts[2], 10) || 0
                        }
                    }
                    seq = await tx.reportSequence.create({
                        data: { id: 'default', value: startVal }
                    })
                }

                // Increment
                seq = await tx.reportSequence.update({
                    where: { id: 'default' },
                    data: { value: { increment: 1 } }
                })

                return seq.value
            })

            const sequence = result.toString().padStart(3, "0")
            reportNumber = `ND-${year}-${month}-${sequence}`
        }

        await prisma.report.update({
            where: { id },
            data: {
                status: 'SUBMITTED',
                submittedAt: new Date(),
                reportNumber
            }
        })
        revalidatePath("/dashboard/reports")
        return { success: true }
    } catch (error) {
        console.error("Submit Report Error:", error)
        return { success: false, error: "Failed to submit report" }
    }
}

export async function deleteReport(id: string) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    // Admin (90) can reject. Root can delete.
    const isAdmin = (user.accessLevel >= 90)
    const isRoot = user.isRoot

    if (!isAdmin && !isRoot) return { success: false, error: "Administrative privileges required" }

    try {
        if (isRoot) {
            // Root: Permanent Delete
            await prisma.report.delete({ where: { id } })
        } else {
            // Admin: Soft "Delete" (Reject)
            await prisma.report.update({
                where: { id },
                data: {
                    status: 'REJECTED',
                    rejectionReason: 'Administrative Removal'
                }
            })
        }

        revalidatePath("/dashboard/reports")
        return { success: true }
    } catch (error) {
        console.error("Delete Report Error:", error)
        return { success: false, error: "Failed to delete report" }
    }
}

export async function reviewReport(id: string, action: 'approve' | 'reject', rejectionReason?: string) {
    const user = await getServerUser()
    if (!user) return { success: false, error: "Unauthorized" }

    const isAdmin = (user.accessLevel >= 50) || user.isRoot
    if (!isAdmin) return { success: false, error: "Administrative privileges required" }

    try {
        const status = action === 'approve' ? 'APPROVED' : 'REVISIONS_REQUIRED'

        await prisma.report.update({
            where: { id },
            data: {
                status,
                reviewerId: user.id,
                // rejectionReason is not in schema yet, skipping persistence for now
            }
        })
        revalidatePath("/dashboard/reports")
        revalidatePath(`/dashboard/reports/${id}`)
        return { success: true }
    } catch (error) {
        console.error("Review Report Error:", error)
        return { success: false, error: "Failed to process review" }
    }
}
