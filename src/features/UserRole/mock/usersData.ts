// Mock users data for development when backend API is not available
import type { User } from '../types/user'
import type { PermissionMatrix, PermissionRow } from '../types/permission'

export const mockUsers: User[] = [
  {
    id: '1',
    name: 'Sokkeang Yeang',
    email: 'sokkeang@pnc.org',
    role: 'admin',
    status: 'Active',
    invitedAt: '2025-01-15T08:00:00Z',
  },
  {
    id: '2',
    name: 'Rathana Sokha',
    email: 'rathana@pnc.org',
    role: 'manager',
    status: 'Active',
    invitedAt: '2025-01-20T10:30:00Z',
  },
  {
    id: '3',
    name: 'King Voeun',
    email: 'king@pnc.org',
    role: 'officer',
    status: 'Active',
    invitedAt: '2025-02-01T09:00:00Z',
  },
  {
    id: '4',
    name: 'Dara Chan',
    email: 'dara@pnc.org',
    role: 'officer',
    status: 'Active',
    invitedAt: '2025-02-10T14:00:00Z',
  },
  {
    id: '5',
    name: 'Bopha Kim',
    email: 'bopha@pnc.org',
    role: 'admin',
    status: 'Active',
    invitedAt: '2025-03-01T11:00:00Z',
  },
  {
    id: '6',
    name: 'Vannak Soeung',
    email: 'vannak@pnc.org',
    role: 'officer',
    status: 'Invited',
    invitedAt: '2025-03-15T08:30:00Z',
  },
  {
    id: '7',
    name: 'Sreyneath Kol',
    email: 'sreyneath@pnc.org',
    role: 'officer',
    status: 'Deactivated',
    invitedAt: '2025-02-20T10:00:00Z',
    deactivatedAt: '2025-04-01T16:00:00Z',
  },
  {
    id: '8',
    name: 'Sophea Heng',
    email: 'sophea@pnc.org',
    role: 'manager',
    status: 'Active',
    invitedAt: '2025-04-05T09:15:00Z',
  },
]

// Mock permission matrix rows for development

const mockRows: PermissionRow[] = [
  {
    capability: 'View users',
    access: { ADM: true, MGR: true, OFF: false },
  },
  {
    capability: 'Manage users',
    access: { ADM: true, MGR: false, OFF: false },
  },
  {
    capability: 'View campaigns',
    access: { ADM: true, MGR: true, OFF: true },
  },
  {
    capability: 'Create campaigns',
    access: { ADM: true, MGR: true, OFF: false },
  },
  {
    capability: 'View sessions',
    access: { ADM: true, MGR: true, OFF: true },
  },
  {
    capability: 'Manage sessions',
    access: { ADM: true, MGR: true, OFF: true },
  },
  {
    capability: 'View partners',
    access: { ADM: true, MGR: true, OFF: true },
  },
  {
    capability: 'View candidates',
    access: { ADM: true, MGR: true, OFF: true },
  },
  {
    capability: 'Manage exam config',
    access: { ADM: true, MGR: true, OFF: false },
  },
  {
    capability: 'Import exam data',
    access: { ADM: true, MGR: true, OFF: true },
  },
  {
    capability: 'View results',
    access: { ADM: true, MGR: true, OFF: false },
  },
  {
    capability: 'Run assessment',
    access: { ADM: true, MGR: false, OFF: true },
  },
  {
    capability: 'Home investigation',
    access: { ADM: true, MGR: false, OFF: true },
  },
  {
    capability: 'Voting & selection',
    access: { ADM: true, MGR: false, OFF: false },
  },
  {
    capability: 'Reports & exports',
    access: { ADM: true, MGR: true, OFF: true },
  },
]

export const mockPermissionMatrix: PermissionMatrix = {
  rows: mockRows,
}

// Mock roles for development
export const mockRolesList: { id: number; name: string }[] = [
  { id: 1, name: 'admin' },
  { id: 2, name: 'manager' },
  { id: 3, name: 'officer' },
]
