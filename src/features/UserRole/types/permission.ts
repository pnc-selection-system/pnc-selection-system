// types/permission.ts

/** Column keys in the permission matrix, left to right. */
export type RoleColumn = 'ADM' | 'MGR' | 'OFF'

export interface RoleDef {
  id: number
  name: string
  key: RoleColumn
}

export const ROLE_COLUMNS: RoleDef[] = [
  { id: 1, name: 'Admin',   key: 'ADM' },
  { id: 2, name: 'Manager', key: 'MGR' },
  { id: 3, name: 'Officer', key: 'OFF' },
]

export interface PermissionRow {
  capability: string
  name: string
  module: string
  access: Record<RoleColumn, boolean>
}

export interface PermissionMatrix {
  rows: PermissionRow[]
  roles: RoleDef[]
}
