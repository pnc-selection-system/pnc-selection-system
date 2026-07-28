<template>
  <DataTableWrapper
    :data="candidates"
    :loading="loading"
    row-key="id"
    empty-text="No candidates found"
    empty-description="Try adjusting your search or filter criteria"
    @row-click="(row) => $emit('row-click', row)"
  >
    <el-table-column prop="student_id" label="ID" width="65" show-overflow-tooltip>
      <template #default="{ row }">
        <span class="whitespace-nowrap font-medium text-slate-700">{{ row.student_id }}</span>
      </template>
    </el-table-column>
    <el-table-column label="Candidate Info" show-overflow-tooltip>
      <template #default="{ row }">
        <div class="candidate-info">
          <div class="info-name">{{ row.fullName }}</div>
          <div class="info-kh">{{ row.fullName_KH }}</div>
          <div class="info-meta">
            <span class="meta-item">
              <span class="meta-label">Gender:</span> {{ row.gender }}
            </span>
            <span class="meta-separator">•</span>
            <span class="meta-item">
              <span class="meta-label">DOB:</span> {{ row.dateOfBirth }}
            </span>
            <span class="meta-separator">•</span>
            <span class="meta-item">
              <span class="meta-label">Phone:</span>
              <span v-if="row.phone" class="meta-value">{{ row.phone }}</span>
              <span v-else class="meta-value meta-empty">---</span>
            </span>
          </div>
        </div>
      </template>
    </el-table-column>
    <el-table-column prop="province" label="Province" width="121" show-overflow-tooltip />
    <el-table-column prop="schoolName" label="School" width="250" show-overflow-tooltip />
    <el-table-column label="NGO Name" width="200" show-overflow-tooltip>
      <template #default="{ row }">
        <span class="text-slate-400" v-if="!row.ngo">---</span>
        <span v-else>{{ row.ngo }}</span>
      </template>
    </el-table-column>
    <el-table-column label="Status" width="200" align="center" show-overflow-tooltip >
      <template #default="{ row }">
        <span :class="['status-badge', statusClass(row.status)]">{{ row.status }}</span>
      </template>
    </el-table-column>
  </DataTableWrapper>
</template>

<script setup lang="ts">
import type { Candidate } from '../types/candidate'
import DataTableWrapper from '@/components/ui/DataTableWrapper.vue'

defineProps<{ candidates: Candidate[]; loading: boolean }>()

defineEmits<{
  'row-click': [row: Candidate]
}>()

function statusClass(status: string): string {
  const map: Record<string, string> = {
    'Registered': 'status-registered',
    'Exam Done': 'status-exam-done',
    'Investigating': 'status-investigating',
    'Assessed': 'status-assessed',
    'Approved': 'status-approved',
    'Rejected': 'status-rejected',
    'On Hold': 'status-on-hold',
    'Interest Assessment Fail': 'status-interest-assessment-fail',
  }
  return map[status] || 'bg-slate-50 text-slate-700 ring-1 ring-inset ring-slate-600/20'
}
</script>

<style scoped>
.candidate-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  line-height: 1.4;
}

.info-name {
  font-weight: 600;
  font-size: 13px;
  color: #1e293b;
}

.info-kh {
  font-size: 12px;
  color: #6b7280;
  margin-bottom: 1px;
}

.info-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px 4px;
  font-size: 11px;
  color: #475569;
}

.meta-item {
  white-space: nowrap;
}

.meta-label {
  color: #94a3b8;
  margin-right: 1px;
}

.meta-value {
  color: #334155;
}

.meta-empty {
  color: #94a3b8;
  font-style: italic;
}

.meta-separator {
  color: #cbd5e1;
  font-size: 10px;
}

.status-badge {
  display: inline-block;
  padding: 3px 10px;
  font-size: 11px;
  font-weight: 600;
  border-radius: 4px;
  white-space: nowrap;
  box-shadow: 0 0 0 1px inset;
}

.status-badge.status-registered {
  color: #065f46;
  background-color: #f0fdf4;
  box-shadow: 0 0 0 1px #10b981 inset;
}

.status-badge.status-exam-done {
  color: #92400e;
  background-color: #fffbeb;
  box-shadow: 0 0 0 1px #f59e0b inset;
}

.status-badge.status-investigating {
  color: #1e40af;
  background-color: #eff6ff;
  box-shadow: 0 0 0 1px #3b82f6 inset;
}

.status-badge.status-assessed {
  color: #5b21b6;
  background-color: #f5f3ff;
  box-shadow: 0 0 0 1px #8b5cf6 inset;
}

.status-badge.status-approved {
  color: #064e3b;
  background-color: #ecfdf5;
  box-shadow: 0 0 0 1px #059669 inset;
}

.status-badge.status-rejected {
  color: #991b1b;
  background-color: #fef2f2;
  box-shadow: 0 0 0 1px #ef4444 inset;
}

.status-badge.status-on-hold {
  color: #475569;
  background-color: #f8fafc;
  box-shadow: 0 0 0 1px #94a3b8 inset;
}

.status-badge.status-interest-assessment-fail {
  color: #991b1b;
  background-color: #fef2f2;
  box-shadow: 0 0 0 1px #ef4444 inset;
}
</style>
