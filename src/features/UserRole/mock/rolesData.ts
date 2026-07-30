// mock/rolesData.ts
// Fallback role definitions used by usePermission when a user's permissions
// are not available from the backend profile.

export interface MockRole {
  id: number
  name: string
  permissions: string[]
}

export const mockRoles: MockRole[] = [
  {
    id: 1,
    name: 'admin',
    permissions: [
      'users:view',
      'campaigns:view',
      'sessions:view',
      'ngos:view',
      'candidates:view',
      'exam:view',
      'exam:import',
      'exam:results',
      'assessment:view',
      'homeinv:view',
      'voting:view',
      'reports:view',
    ],
  },
  {
    id: 2,
    name: 'manager',
    permissions: [
      'users:view',
      'campaigns:view',
      'sessions:view',
      'ngos:view',
      'candidates:view',
      'exam:view',
      'exam:import',
      'exam:results',
      'assessment:view',
      'reports:view',
    ],
  },
  {
    id: 3,
    name: 'officer',
    permissions: [
      'campaigns:view',
      'campaigns:create',
      'sessions:view',
      'candidates:view',
      'exam:view',
      'exam:import',
      'assessment:view',
      'assessment:manage',
      'homeinv:view',
    ],
  },
]
