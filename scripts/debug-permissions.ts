
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log("--- Checking Users ---")
    const users = await prisma.user.findMany({
        include: {
            rank: {
                include: {
                    systemRole: true
                }
            },
            systemRole: true
        }
    })

    users.forEach(u => {
        console.log(`User: ${u.email} (${u.rpName})`)
        console.log(`  isRoot (Boolean): ${u.isRoot}`)
        console.log(`  Rank: ${u.rank?.name}`)
        console.log(`  Rank->SystemRole: ${u.rank?.systemRole?.name} (Level: ${u.rank?.systemRole?.level})`)
        console.log(`  User->SystemRole: ${u.systemRole?.name} (Level: ${u.systemRole?.level})`)

        let effectiveLevel = 0
        if (u.isRoot) effectiveLevel = 100
        else {
            effectiveLevel = u.systemRole?.level ?? u.rank?.systemRole?.level ?? 0
        }
        console.log(`  CALCULATED Effective Level: ${effectiveLevel}`)
        console.log("---")
    })

    console.log("\n--- Checking Ranks & Roles ---")
    const ranks = await prisma.rank.findMany({
        include: { systemRole: true }
    })
    console.log("Ranks:", JSON.stringify(ranks, null, 2))

    const roles = await prisma.systemRole.findMany()
    console.log("System Roles:", JSON.stringify(roles, null, 2))

}

main()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect())
