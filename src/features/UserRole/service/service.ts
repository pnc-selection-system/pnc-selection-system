// service/service.ts
// Thin API layer connecting to the Laravel backend.
// Uses the shared axios instance from @/plugins/axios which
// automatically injects the Bearer token from cookies.

import api from '@/plugins/axios'
import type { User, NewUserInput } from '../types/user'
import type { PermissionMatrix, RoleColumn } from '../types/permission'
import { ROLE_COLUMNS } from '../types/permission'

const BASE_URL = '/setup/users-roles'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extract the payload from a Laravel JSON:API envelope.
 *
 * Backend shape:
 *   { success: boolean, data: T, message: string, meta?: any }
 *
 * For paginated lists `data` itself can be { data: T[], ... pagination }.
 * This helper drills down to the actual entity / list.
 */
function extractData<T>(response: any): T {
  const body = response?.data
  if (!body) return response as T

  // Paginated collection: body.data = { data: [...], current_page, ... }
  if (body.data && Array.isArray(body.data.data)) {
    return body.data as T
  }

  return body.data as T
}

/** Map a backend user row to the frontend User shape. */
function mapUser(raw: any): User {
  const roleName = raw.role?.name ?? raw.role ?? 'Officer'
  return {
    id: String(raw.id),
    name: raw.name,
    email: raw.email,
    role: roleName,
    status: raw.active === true || raw.active === null ? 'Active' : 'Deactivated',
    invitedAt: raw.created_at ?? undefined,
    deactivatedAt: raw.deactivated_at ?? raw.updated_at ?? undefined,
  }
}

/**
 * The frontend sends `role` (string), but the backend expects `role_id` (int).
 * This helper resolves by fetching the roles list on first call.
 */
let _rolesCache: { id: number; name: string }[] | null = null

async function resolveRoleId(roleName: string): Promise<number | null> {
  if (!_rolesCache) {
    const res = await api.get(`${BASE_URL}/roles`)
    _rolesCache = extractData<{ id: number; name: string }[]>(res) ?? []
  }
  return _rolesCache.find((r) => r.name.toLowerCase() === roleName.toLowerCase())?.id ?? null
}

// ---------------------------------------------------------------------------
// Exported service
// ---------------------------------------------------------------------------

export const usersRolesService = {
  /** Fetch all users from the backend. */
  async getUsers(): Promise<User[]> {
    const res = await api.get(`${BASE_URL}/users/all`)
    const raw: any[] = extractData(res) ?? []
    return raw.map(mapUser)
  },

  /** Fetch paginated users (supports search). */
  async getUsersPaginated(params?: { search?: string; per_page?: number }): Promise<{
    users: User[]
    pagination: any
  }> {
    const res = await api.get(`${BASE_URL}/users`, { params })
    const payload = res?.data?.data ?? res?.data ?? { data: [] }
    const rawList: any[] = payload.data ?? payload ?? []
    return {
      users: rawList.map(mapUser),
      pagination: {
        current_page: payload.current_page,
        last_page: payload.last_page,
        per_page: payload.per_page,
        total: payload.total,
      },
    }
  },

  /** Create a new user. */
  async addUser(input: NewUserInput): Promise<User> {
    const roleId = await resolveRoleId(input.role)
    const payload: any = {
      name: input.name,
      email: input.email,
      active: true, // Set user as active by default so they can login immediately
    }
    if (roleId) {
      payload.role_id = roleId
    } else {
      // Send the role name so the backend can resolve it (case-insensitive)
      payload.role = input.role
    }
    if (input.password) {
      payload.password = input.password
    }
    const res = await api.post(`${BASE_URL}/users`, payload)
    const raw = extractData<any>(res) ?? res?.data?.data
    return mapUser(raw)
  },

  /** Deactivate a user by ID. */
  async deactivateUser(id: string): Promise<User> {
    const res = await api.post(`${BASE_URL}/users/${id}/deactivate`)
    const raw = extractData<any>(res) ?? res?.data?.data
    return mapUser(raw)
  },

  /** Activate a user by ID. */
  async activateUser(id: string): Promise<User> {
    const res = await api.post(`${BASE_URL}/users/${id}/activate`)
    const raw = extractData<any>(res) ?? res?.data?.data
    return mapUser(raw)
  },

  /** Fetch the permission matrix. */
  async getPermissionMatrix(): Promise<PermissionMatrix> {
    const res = await api.get(`${BASE_URL}/permission-matrix`)
    const raw = extractData<any>(res) ?? res?.data?.data ?? { rows: [], roles: [] }
    return raw as PermissionMatrix
  },

  /** Toggle a single permission for a role. */
  async togglePermission(permissionName: string, roleKey: RoleColumn, granted: boolean): Promise<void> {
    const roleDef = ROLE_COLUMNS.find((r) => r.key === roleKey)
    if (!roleDef) throw new Error(`Unknown role key: ${roleKey}`)

    await api.post(`${BASE_URL}/permission-matrix/toggle`, {
      permission_name: permissionName,
      role_name: roleDef.name,
      granted,
    })
  },

  /** Fetch available roles (for dropdowns). */
  async getRoles(): Promise<{ id: number; name: string }[]> {
    const res = await api.get(`${BASE_URL}/roles`)
    const list = extractData<{ id: number; name: string }[]>(res) ?? []
    _rolesCache = list
    return list
  },
}
