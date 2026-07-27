/**
 * Maps the user's stored role name to a matrix role (ADM | MGR | OFF).
 * Used by both the permission composable and the route guard so the
 * mapping stays in sync.
 */
export const ROLE_MAP: Record<string, 'ADM' | 'MGR' | 'OFF'> = {
  admin: 'ADM',
  'Selection Manager': 'ADM',
  manager: 'MGR',
  'Selection Officer': 'MGR',
  officer: 'OFF',
  Investigator: 'OFF',
  Committee: 'OFF',
}

/**
 * Resolve a role name to its matrix badge.
 * The lookup is case-insensitive so that "Admin", "admin", "ADMIN" etc.
 * all map to 'ADM'.
 */
export function toMatrixRole(
  role: string | undefined,
): 'ADM' | 'MGR' | 'OFF' | null {
  if (!role) return null
  const key = role.toLowerCase()
  return ROLE_MAP[key] ?? null
}

/** Extract role name from various formats (string or object). */
export function extractRoleName(role: string | { name?: string } | undefined): string | undefined {
  if (!role) return undefined
  if (typeof role === 'string') return role
  return role.name
}
