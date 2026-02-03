import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { getUsers, getRanks } from "@/app/actions/user"
import { getSystemRoles } from "@/app/actions/roles"
import UserManagement from "./UserManagement"

export default async function AdminUsersPage() {
    const session = await getServerSession(authOptions)

    // Basic role check - Level 90+ (Admin/Root)
    const accessLevel = session?.user?.accessLevel || 0
    const isRoot = session?.user?.isRoot || false

    if (accessLevel < 90 && !isRoot) {
        redirect("/dashboard")
    }

    const [users, ranks, roles] = await Promise.all([
        getUsers(),
        getRanks(),
        getSystemRoles()
    ])

    return <UserManagement users={users} ranks={ranks} roles={roles} currentUser={session!.user} />
}
