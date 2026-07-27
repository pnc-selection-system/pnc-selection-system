// types/permission.ts

/** Column keys in the permission matrix, left to right. */
export type RoleColumn = 'ADM' | 'MGR' | 'OFF'

export const ROLE_COLUMNS: { key: RoleColumn; label: string }[] = [
  { key: 'ADM', label: 'ADM' },
  { key: 'MGR', label: 'MGR' },
  { key: 'OFF', label: 'OFF' },
]

export interface PermissionRow {
  capability: string
  access: Record<RoleColumn, boolean>
}

export interface PermissionMatrix {
  rows: PermissionRow[]
}
