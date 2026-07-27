// types/user.ts

export type UserStatus = 'Active' | 'Invited' | 'Deactivated'

/**
 * Roles are free-text on purpose — Super Admin can define custom roles.
 * The permission matrix (see permission.ts) is what actually gates access,
 * not this label.
 */
export type UserRole =
  | 'Selection Manager'
  | 'Selection Officer'
  | 'Investigator'
  | 'Committee'
  | 'Officer'
  | (string & {})

export interface User {
  id: string
  name: string
  email: string
  role: UserRole
  status: UserStatus
  invitedAt?: string
  deactivatedAt?: string
}

export interface NewUserInput {
  name: string
  email: string
  role: UserRole
  password?: string
}
