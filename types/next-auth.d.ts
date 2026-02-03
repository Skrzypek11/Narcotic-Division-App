import { DefaultSession } from "next-auth"

declare module "next-auth" {
    interface Session {
        user: {
            id: string
            badgeNumber: string
            rank: {
                id: string
                name: string
            }
            isRoot: boolean
            systemRole: string
            accessLevel: number
            permissions: string[]
        } & DefaultSession["user"]
    }

    interface User {
        id: string
        badgeNumber: string
        rank: {
            id: string
            name: string
        }
        isRoot: boolean
        systemRole: string
        accessLevel: number
        permissions: string[]
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string
        badgeNumber: string
        rank: {
            id: string
            name: string
        }
        isRoot: boolean
        systemRole: string
        accessLevel: number
        permissions: string[]
    }
}
