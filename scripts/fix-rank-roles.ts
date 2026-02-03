
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    console.log("Starting Rank -> SystemRole Migration...")

    // 1. Get Roles
    // 1. Upsert Roles to ensure they exist
    const roleRoot = await prisma.systemRole.upsert({
        where: { name: 'ROOT' },
        update: {},
        create: { name: 'ROOT', level: 100, color: '#ff0000', permissions: '["*"]' }
    })
    const roleAdmin = await prisma.systemRole.upsert({
        where: { name: 'ADMIN' },
        update: {},
        create: { name: 'ADMIN', level: 90, color: '#ffa500', permissions: '["manage_users","manage_ranks","manage_reports"]' }
    })
    const roleMod = await prisma.systemRole.upsert({
        where: { name: 'MODERATOR' },
        update: {},
        create: { name: 'MODERATOR', level: 50, color: '#0000ff', permissions: '["review_reports"]' }
    })
    const roleMember = await prisma.systemRole.upsert({
        where: { name: 'MEMBER' },
        update: {},
        create: { name: 'MEMBER', level: 10, color: '#00ff00', permissions: '["create_report"]' }
    })
    const roleGuest = await prisma.systemRole.upsert({
        where: { name: 'GUEST' },
        update: {},
        create: { name: 'GUEST', level: 0, color: '#808080', permissions: '[]' }
    })

    const roleMap = {
        ROOT: roleRoot,
        ADMIN: roleAdmin,
        MODERATOR: roleMod,
        MEMBER: roleMember,
        GUEST: roleGuest,
    }

    // 2. Get Ranks
    const ranks = await prisma.rank.findMany()
    console.log(`Found ${ranks.length} ranks to check.`)

    for (const rank of ranks) {
        let targetRoleId = roleMap.MEMBER?.id // Default to MEMBER

        const name = rank.name.toLowerCase()

        if (name.includes('root')) {
            targetRoleId = roleMap.ROOT?.id
        } else if (name.includes('commander') || name.includes('chief') || name.includes('director')) {
            targetRoleId = roleMap.ADMIN?.id
        } else if (name.includes('captain') || name.includes('lieutenant')) {
            targetRoleId = roleMap.ADMIN?.id // Give them admin for now, or MODERATOR
        } else if (name.includes('sergeant')) {
            targetRoleId = roleMap.MODERATOR?.id
        } else if (name.includes('recruit') || name.includes('guest')) {
            targetRoleId = roleMap.GUEST?.id
        }

        // Update
        if (targetRoleId) {
            console.log(`Updating Rank '${rank.name}' -> Role ID: ${targetRoleId}`)
            await prisma.rank.update({
                where: { id: rank.id },
                data: { systemRoleId: targetRoleId }
            })
        }
    }

    console.log("Migration Complete.")
}

main()
    .catch(console.error)
    .finally(async () => await prisma.$disconnect())
