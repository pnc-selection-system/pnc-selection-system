<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import type { VotingRound } from '../types/round'
import { statusLabels } from '../types/round'
import { fetchRounds, lockRound as lockRoundApi } from '../service/roundService'
import RoundFormModal from '../components/RoundFormModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseBadge from '@/components/base/BaseBadge.vue'
import LoadingSpinner from '@/components/ui/LoadingSpinner.vue'
import ErrorAlert from '@/components/ui/ErrorAlert.vue'
import DataTableWrapper from '@/components/ui/DataTableWrapper.vue'
import FormAction from '@/components/ui/FormAction.vue'
import { formatDateShort } from '@/utils/date'

const router = useRouter()

const loading = ref(true)
const error = ref('')
const rounds = ref<VotingRound[]>([])
const showFormModal = ref(false)
const editingRound = ref<VotingRound | null>(null)
const lockingId = ref<number | null>(null)

async function loadRounds() {
  loading.value = true
  error.value = ''
  try {
    rounds.value = await fetchRounds()
  } catch (err: any) {
    error.value = err?.response?.data?.message ?? 'Failed to load voting rounds'
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  editingRound.value = null
  showFormModal.value = true
}

function handleViewRound(round: VotingRound) {
  router.push({ name: 'voting-selection', query: { round_id: round.id } })
}

function openEditModal(round: VotingRound) {
  editingRound.value = round
  showFormModal.value = true
}

function closeFormModal() {
  showFormModal.value = false
  editingRound.value = null
}

function onSaved(round: VotingRound) {
  loadRounds()
}

async function handleLock(round: VotingRound) {
  if (!confirm(`Lock "${round.name}"? This will close the round.`)) return
  lockingId.value = round.id
  try {
    await lockRoundApi(round.id)
    await loadRounds()
  } catch (err: any) {
    alert(err?.response?.data?.message ?? 'Failed to lock round')
  } finally {
    lockingId.value = null
  }
}

onMounted(() => loadRounds())
</script>

<template>
  <div class="px-6 py-6">
    <div class="mx-auto max-w-[1200px] space-y-4">

      <div class="flex items-center justify-between">
        <div>
          <p class="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">
            DECISION / VOTING ROUNDS
          </p>
          <h1 class="mt-1 text-2xl font-bold text-slate-800">Voting Rounds</h1>
        </div>
        <BaseButton variant="primary" @click="openCreateModal">
          + New Round
        </BaseButton>
      </div>

      <div v-if="loading && rounds.length === 0" class="flex justify-center py-12">
        <LoadingSpinner />
      </div>

      <div v-else-if="error" class="mb-4">
        <ErrorAlert :message="error" />
        <div class="mt-3 flex justify-end">
          <BaseButton @click="loadRounds" variant="secondary" class="!w-auto !rounded !px-3 !py-1 text-sm">
            Retry
          </BaseButton>
        </div>
      </div>

      <template v-else>
        <DataTableWrapper
          :data="rounds"
          :loading="loading"
          empty-text="No voting rounds found"
          empty-description="Create a new voting round to get started"
        >
          <el-table-column label="Round Name" min-width="140">
            <template #default="{ row }">
              <p class="text-sm font-semibold text-slate-900">{{ row.name }}</p>
            </template>
          </el-table-column>
          <el-table-column label="Campaign" width="120">
            <template #default="{ row }">
              <span class="text-xs text-slate-600">{{ row.campaign?.name ?? `#${row.campaign_id}` }}</span>
            </template>
          </el-table-column>
          <el-table-column label="Province" width="110">
            <template #default="{ row }">
              <span class="text-xs text-slate-700">{{ row.province?.name ?? '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="District" width="110">
            <template #default="{ row }">
              <span class="text-xs text-slate-700">{{ row.district?.name ?? '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="Method" width="100">
            <template #default="{ row }">
              <span class="text-xs text-slate-600">{{ row.voting_method }}</span>
            </template>
          </el-table-column>
          <el-table-column label="Start Date" width="120">
            <template #default="{ row }">
              <span class="text-xs text-slate-700">{{ row.start_date ? formatDateShort(row.start_date) : '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="End Date" width="120">
            <template #default="{ row }">
              <span class="text-xs text-slate-700">{{ row.end_date ? formatDateShort(row.end_date) : '—' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="Members" width="90" align="center">
            <template #default="{ row }">
              <span class="text-xs text-slate-600">{{ row.total_members }}</span>
            </template>
          </el-table-column>
          <el-table-column label="Status" width="110">
            <template #default="{ row }">
              <BaseBadge
                :type="row.status === 'Open' ? 'primary' : 'info'"
                size="small"
              >
                {{ statusLabels[row.status] }}
              </BaseBadge>
            </template>
          </el-table-column>
          <el-table-column label="Actions" width="180" fixed="right">
            <template #default="{ row }">
              <div class="flex items-center gap-1">
                <FormAction
                  :show-edit="row.status !== 'Closed'"
                  @edit="openEditModal(row)"
                  @view="handleViewRound(row)"
                />
                <button
                  v-if="row.status === 'Open'"
                  type="button"
                  class="rounded px-2 py-1 text-[11px] font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                  :disabled="lockingId === row.id"
                  @click="handleLock(row)"
                >
                  {{ lockingId === row.id ? '...' : 'Lock' }}
                </button>
              </div>
            </template>
          </el-table-column>
        </DataTableWrapper>
      </template>
    </div>

    <RoundFormModal
      :visible="showFormModal"
      :round="editingRound"
      @close="closeFormModal"
      @saved="onSaved"
    />
  </div>
</template>
