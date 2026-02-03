import { NextAuthOptions, getServerSession } from "next-auth"
import CredentialsProvider from "next-auth/providers/credentials"
import { prisma } from "@/lib/prisma"
import bcrypt from "bcryptjs"

export const authOptions: NextAuthOptions = {
    providers: [
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) return null

                const user = await prisma.user.findUnique({
                    where: { email: credentials.email },
                    include: {
                        rank: { include: { systemRole: true } },
                        systemRole: true
                    }
                })

                if (!user) return null

                const isValid = await bcrypt.compare(credentials.password, user.password)

                if (!isValid) return null

                // Determine effective role
                // Priority: ROOT boolean > User System Role > Rank Default Role > GUEST
                const userRole = user.systemRole
                const rankRole = user.rank.systemRole

                // We map this to a flat structure for the session
                const effectiveRoleName = user.isRoot ? 'ROOT' : (userRole?.name || rankRole?.name || 'Guest')
                const effectiveLevel = user.isRoot ? 100 : (userRole?.level ?? rankRole?.level ?? 0)
                const permissions = user.isRoot ? ['*'] : JSON.parse((userRole?.permissions || rankRole?.permissions || '[]') as string)

                return {
                    id: user.id,
                    name: user.rpName,
                    email: user.email,
                    image: user.avatarUrl,
                    badgeNumber: user.badgeNumber,
                    isRoot: user.isRoot,
                    systemRole: effectiveRoleName,
                    accessLevel: effectiveLevel,
                    permissions: permissions,
                    rank: {
                        id: user.rank.id,
                        name: user.rank.name
                    }
                }
            }
        })
    ],
    session: {
        strategy: "jwt",
        maxAge: 30 * 24 * 60 * 60, // 30 days
    },
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id
                token.badgeNumber = user.badgeNumber
                token.rank = user.rank
                token.isRoot = user.isRoot
                token.systemRole = user.systemRole
                token.accessLevel = user.accessLevel
                token.permissions = user.permissions
            }
            return token
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.id = token.id
                session.user.badgeNumber = token.badgeNumber
                session.user.rank = token.rank
                session.user.isRoot = token.isRoot ?? false
                session.user.systemRole = token.systemRole
                session.user.accessLevel = token.accessLevel
                session.user.permissions = token.permissions
            }
            return session
        }
    },
    pages: {
        signIn: "/login",
    }
}

export async function getServerUser() {
    const session = await getServerSession(authOptions)
    return session?.user
}
