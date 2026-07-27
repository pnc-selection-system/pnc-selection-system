// service/service.ts
// Thin API layer connecting to the Laravel backend.
// Uses the shared axios instance from @/plugins/axios which
// automatically injects the Bearer token from cookies.

import api from '@/plugins/axios'
import type { User, NewUserInput } from '../types/user'
import type { PermissionMatrix } from '../types/permission'
import {
  mockUsers,
  mockPermissionMatrix,
  mockRolesList,
} from '../mock/usersData'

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
    try {
      const res = await api.get(`${BASE_URL}/roles`)
      _rolesCache = extractData<{ id: number; name: string }[]>(res) ?? []
    } catch {
      _rolesCache = []
    }
  }
  return _rolesCache.find((r) => r.name === roleName)?.id ?? null
}

// ---------------------------------------------------------------------------
// Exported service
// ---------------------------------------------------------------------------

export const usersRolesService = {
  /** Fetch all users from the backend. */
  async getUsers(): Promise<User[]> {
    try {
      const res = await api.get(`${BASE_URL}/users/all`)
      const raw: any[] = extractData(res) ?? []
      return raw.map(mapUser)
    } catch {
      // Return mock data if API is not available
      return mockUsers
    }
  },

  /** Fetch paginated users (supports search). */
  async getUsersPaginated(params?: { search?: string; per_page?: number }): Promise<{
    users: User[]
    pagination: any
  }> {
    try {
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
    } catch {
      // Return mock data if API is not available
      const q = params?.search?.toLowerCase() ?? ''
      const filtered = q
        ? mockUsers.filter(
            (u) =>
              u.name.toLowerCase().includes(q) ||
              u.email.toLowerCase().includes(q) ||
              u.role.toLowerCase().includes(q),
          )
        : mockUsers
      return {
        users: filtered,
        pagination: { current_page: 1, last_page: 1, per_page: 50, total: filtered.length },
      }
    }
  },

  /** Create a new user. */
  async addUser(input: NewUserInput): Promise<User> {
    try {
      const roleId = await resolveRoleId(input.role)
      const payload: any = {
        name: input.name,
        email: input.email,
        role_id: roleId,
        active: true, // Set user as active by default so they can login immediately
      }
      if (input.password) {
        payload.password = input.password
      }
      const res = await api.post(`${BASE_URL}/users`, payload)
      const raw = extractData<any>(res) ?? res?.data?.data
      return mapUser(raw)
    } catch {
      // Mock add user when API is not available
      const newUser: User = {
        id: String(Date.now()),
        name: input.name,
        email: input.email,
        role: input.role,
        status: 'Active', // New users should be Active by default so they can login
        invitedAt: new Date().toISOString(),
      }
      return newUser
    }
  },

  /** Deactivate a user by ID. */
  async deactivateUser(id: string): Promise<User> {
    try {
      const res = await api.post(`${BASE_URL}/users/${id}/deactivate`)
      const raw = extractData<any>(res) ?? res?.data?.data
      return mapUser(raw)
    } catch {
      // Mock deactivate when API is not available
      const user = mockUsers.find((u) => u.id === id)
      if (user) {
        return { ...user, status: 'Deactivated', deactivatedAt: new Date().toISOString() }
      }
      throw new Error('User not found')
    }
  },

  /** Activate a user by ID. */
  async activateUser(id: string): Promise<User> {
    try {
      const res = await api.post(`${BASE_URL}/users/${id}/activate`)
      const raw = extractData<any>(res) ?? res?.data?.data
      return mapUser(raw)
    } catch {
      // Mock activate when API is not available
      const user = mockUsers.find((u) => u.id === id)
      if (user) {
        return { ...user, status: 'Active' }
      }
      throw new Error('User not found')
    }
  },

  /** Fetch the permission matrix. */
  async getPermissionMatrix(): Promise<PermissionMatrix> {
    try {
      const res = await api.get(`${BASE_URL}/permission-matrix`)
      const raw = extractData<any>(res) ?? res?.data?.data ?? { rows: [] }
      return raw as PermissionMatrix
    } catch {
      // Return mock permission matrix if API is not available
      return mockPermissionMatrix
    }
  },

  /** Fetch available roles (for dropdowns). */
  async getRoles(): Promise<{ id: number; name: string }[]> {
    try {
      const res = await api.get(`${BASE_URL}/roles`)
      const list = extractData<{ id: number; name: string }[]>(res) ?? []
      _rolesCache = list
      return list
    } catch {
      // Return mock roles if API is not available
      return mockRolesList
    }
  },
}
