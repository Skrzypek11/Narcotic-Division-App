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
                    include: { rank: true }
                })

                if (!user) return null

                const isValid = await bcrypt.compare(credentials.password, user.password)

                if (!isValid) return null

                const effectiveRole = user.isRoot ? 'ROOT' : (user.customSystemRole || user.rank.systemRole)

                return {
                    id: user.id,
                    name: user.rpName,
                    email: user.email,
                    image: user.avatarUrl,
                    badgeNumber: user.badgeNumber,
                    isRoot: user.isRoot,
                    customSystemRole: user.customSystemRole,
                    rank: {
                        id: user.rank.id,
                        name: user.rank.name,
                        systemRole: effectiveRole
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
                token.customSystemRole = user.customSystemRole
            }
            return token
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.id = token.id
                session.user.badgeNumber = token.badgeNumber
                session.user.rank = token.rank
                session.user.isRoot = token.isRoot ?? false
                session.user.customSystemRole = token.customSystemRole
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
