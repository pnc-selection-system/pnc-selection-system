import type { RouteRecordRaw } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import VotingSelectionView from './VotingSelectionView.vue'

const routes: RouteRecordRaw[] = [
  {
    path: '/decision/voting-rounds',
    component: AppLayout,
    children: [
      {
        path: '',
        name: 'voting-rounds',
        component: () => import('./RoundManagementView.vue'),
      },
    ],
  },
  {
    path: '/decision/voting-selection',
    component: AppLayout,
    children: [
      {
        path: '',
        name: 'voting-selection',
        component: VotingSelectionView,
      },
    ],
  },
  {
    path: '/decision/results-management',
    component: AppLayout,
    children: [
      {
        path: '',
        name: 'results-management',
        component: () => import('./ResultsManagementView.vue'),
      },
    ],
  },
]

export default routes
