import { computed } from 'vue'
import { useAuthStore } from '@/features/auth/store/authStore'
import { mockRoles } from '@/features/UserRoles/mock/rolesData'
import { toMatrixRole, extractRoleName } from '@/utils/roles'

export function usePermission() {
  const authStore = useAuthStore()

  /** The matrix role for the current user — 'ADM', 'MGR', 'OFF', or null. */
  const userRole = computed<'ADM' | 'MGR' | 'OFF' | null>(() => {
    const user = authStore.user
    if (!user) return null
    const roleName = extractRoleName(user.role)
    return toMatrixRole(roleName)
  })

  /** Check if the current user has one of the given matrix roles. */
  function hasRole(...roles: ('ADM' | 'MGR' | 'OFF')[]): boolean {
    return roles.length === 0 || (userRole.value !== null && roles.includes(userRole.value))
  }

  // ── Existing permission-set logic (kept for backward compat) ──

  const permissions = computed<Set<string>>(() => {
    const user = authStore.user
    if (!user) return new Set()

    // 1. Use permissions from backend profile if available
    if ((user as any).permissions?.length) {
      return new Set((user as any).permissions)
    }

    // 2. Fallback: resolve from mock roles by role_id or role name
    const matched = mockRoles.find(
      (r) =>
        String(r.id) === String((user as any).role_id) ||
        r.name.toLowerCase() === (user.role ?? '').toLowerCase(),
    )

    return new Set(matched?.permissions ?? [])
  })

  const isAdmin = computed(() => {
    const user = authStore.user
    if (!user) return false
    const roleName = extractRoleName(user.role)
    return (
      roleName?.toLowerCase() === 'admin' ||
      String((user as any).role_id) === '1' ||
      userRole.value === 'ADM'
    )
  })

  function can(...keys: string[]): boolean {
    return isAdmin.value || keys.every((k) => permissions.value.has(k))
  }

  function canAny(...keys: string[]): boolean {
    return isAdmin.value || keys.some((k) => permissions.value.has(k))
  }

  return { permissions, isAdmin, can, canAny, userRole, hasRole }
}
