import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'
import 'dotenv/config'

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.DATABASE_URL
        }
    }
})

async function main() {
    const password = await bcrypt.hash('password123', 10)

    // Create System Roles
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

    // Create Ranks
    const rootRank = await prisma.rank.upsert({
        where: { name: 'Root' },
        update: {},
        create: {
            name: 'Root',
            order: 100,
            systemRoleId: roleRoot.id
        }
    })

    await prisma.rank.upsert({
        where: { name: 'Chief' },
        update: {},
        create: {
            name: 'Chief',
            order: 90,
            systemRoleId: roleAdmin.id
        }
    })

    await prisma.rank.upsert({
        where: { name: 'Lieutenant' },
        update: {},
        create: {
            name: 'Lieutenant',
            order: 70,
            systemRoleId: roleMod.id
        }
    })

    await prisma.rank.upsert({
        where: { name: 'Officer' },
        update: {},
        create: {
            name: 'Officer',
            order: 50,
            systemRoleId: roleMember.id
        }
    })

    await prisma.rank.upsert({
        where: { name: 'Recruit' },
        update: {},
        create: {
            name: 'Recruit',
            order: 10,
            systemRoleId: roleGuest.id
        }
    })

    // Create Root User
    const user = await prisma.user.upsert({
        where: { email: 'root@narcotic.div' },
        update: {},
        create: {
            email: 'root@narcotic.div',
            rpName: 'System Administrator',
            badgeNumber: '000',
            password,
            rankId: rootRank.id,
            phoneNumber: '555-0000',
            avatarUrl: '/images/default-avatar.png'
        }
    })

    console.log({ user })
}

main()
    .then(async () => {
        await prisma.$disconnect()
    })
    .catch(async (e) => {
        console.error(e)
        await prisma.$disconnect()
        process.exit(1)
    })
