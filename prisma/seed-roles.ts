import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
    const roles = [
        { name: 'Guest', level: 0, color: '#9ca3af', permissions: '[]' },
        { name: 'Member', level: 1, color: '#3b82f6', permissions: '["VIEW_DASHBOARD"]' },
        { name: 'Mod', level: 50, color: '#f59e0b', permissions: '["MANAGE_USERS", "VIEW_LOGS"]' },
        { name: 'Admin', level: 90, color: '#ef4444', permissions: '["MANAGE_USERS", "MANAGE_ROLES", "VIEW_LOGS", "MANAGE_SYSTEM"]' },
        { name: 'Root', level: 100, color: '#a855f7', permissions: '["*"]' },
    ]

    for (const role of roles) {
        await prisma.systemRole.upsert({
            where: { name: role.name },
            update: { level: role.level, color: role.color },
            create: role,
        })
    }

    console.log('System Roles Seeded')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
