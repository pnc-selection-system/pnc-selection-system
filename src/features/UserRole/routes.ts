import type { RouteRecordRaw } from 'vue-router'

export const usersRolesRoutes: RouteRecordRaw[] = [
  {
    path: '/users',
    component: () => import('@/layouts/AppLayout.vue'),
    children: [
      {
        path: '',
        name: 'setup.users-roles',
        component: () => import('./view/UsersRolesView.vue'),
        meta: {
          requiresAuth: true,
          title: 'Users & roles',
          roles: ['ADM'],
        },
      },
    ],
  },
]

export default usersRolesRoutes
