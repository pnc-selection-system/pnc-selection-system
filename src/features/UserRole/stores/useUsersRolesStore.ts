// stores/useUsersRolesStore.ts
import { defineStore } from 'pinia'
import { usersRolesService } from '../service/service'
import type { User, NewUserInput } from '../types/user'
import type { PermissionMatrix, RoleColumn } from '../types/permission'

interface State {
  users: User[]
  matrix: PermissionMatrix | null
  query: string
  loading: boolean
  submitting: boolean
  error: string | null
}

export const useUsersRolesStore = defineStore('usersRoles', {
  state: (): State => ({
    users: [],
    matrix: null,
    query: '',
    loading: false,
    submitting: false,
    error: null,
  }),

  getters: {
    filteredUsers(state): User[] {
      const q = state.query.trim().toLowerCase()
      if (!q) return state.users
      return state.users.filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q),
      )
    },
    isEmpty(state): boolean {
      return !state.loading && state.users.length === 0
    },
  },

  actions: {
    // Fetch users immediately — permission matrix loads independently below
    async fetchUsersOnly() {
      this.loading = true
      this.error = null
      try {
        this.users = await usersRolesService.getUsers()
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Failed to load users.'
      } finally {
        this.loading = false
      }
    },

    async fetchMatrixOnly() {
      try {
        this.matrix = await usersRolesService.getPermissionMatrix()
      } catch (e) {
        // Silently ignore — matrix is secondary content
      }
    },

    setQuery(value: string) {
      this.query = value
    },

    async addUser(input: NewUserInput) {
      this.submitting = true
      this.error = null
      try {
        const user = await usersRolesService.addUser(input)
        this.users.unshift(user)
        return user
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Failed to add user.'
        throw e
      } finally {
        this.submitting = false
      }
    },

    async deactivateUser(id: string) {
      const prior = this.users.find((u) => u.id === id)?.status
      // optimistic update — snap back on failure
      const target = this.users.find((u) => u.id === id)
      if (target) target.status = 'Deactivated'
      try {
        await usersRolesService.deactivateUser(id)
      } catch (e) {
        if (target && prior) target.status = prior
        this.error = e instanceof Error ? e.message : 'Failed to deactivate user.'
        throw e
      }
    },

    async togglePermission(permissionName: string, roleKey: RoleColumn, granted: boolean) {
      try {
        await usersRolesService.togglePermission(permissionName, roleKey, granted)
        // Refresh the matrix to reflect the change
        await this.fetchMatrixOnly()
      } catch (e) {
        this.error = e instanceof Error ? e.message : 'Failed to update permission.'
        throw e
      }
    },
  },
})
