<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import type { VotingRound, VotingMethod } from '../types/round'
import { createRound, updateRound } from '../service/roundService'
import { fetchCampaigns } from '@/features/campaign/services/campaign'
import { fetchProvinces, fetchDistricts } from '@/features/InformationSession/service/service'
import type { Campaign } from '@/features/campaign/types'
import type { LocationOption } from '@/features/InformationSession/types/session'
import BaseModal from '@/components/base/BaseModal.vue'
import BaseButton from '@/components/base/BaseButton.vue'
import BaseInput from '@/components/base/BaseInput.vue'
import BaseSelect from '@/components/base/BaseSelect.vue'

const props = defineProps<{
  visible: boolean
  round: VotingRound | null
  campaignId?: number
}>()

const emit = defineEmits<{
  close: []
  saved: [round: VotingRound]
}>()

const saving = ref(false)
const isEditing = ref(false)
const campaigns = ref<Campaign[]>([])
const activeCampaign = computed(() => campaigns.value.find((c) => c.status === 'Active'))
const provinces = ref<LocationOption[]>([])
const districts = ref<LocationOption[]>([])
const loadingProvinces = ref(false)
const loadingDistricts = ref(false)
const form = ref({
  name: '',
  campaign_id: 0,
  voting_method: 'Majority' as VotingMethod,
  province_id: null as number | null,
  district_id: null as number | null,
  start_date: '',
  end_date: '',
  quorum: '0',
  pass_threshold: '50',
  waitlist_cap: '0',
  total_members: '0',
})
const errors = ref<Record<string, string>>({})

const today = new Date().toISOString().split('T')[0] ?? ''

const provinceOptions = computed(() =>
  provinces.value.map((p) => ({ value: p.id, label: p.name })),
)

const districtOptions = computed(() =>
  districts.value.map((d) => ({ value: d.id, label: d.name })),
)

async function loadCampaigns() {
  try {
    const data = await fetchCampaigns()
    campaigns.value = data
    // Auto-set campaign_id to active campaign
    if (!props.round) {
      const active = data.find((c) => c.status === 'Active')
      if (active) {
        form.value.campaign_id = active.id
      }
    }
  } catch {
    campaigns.value = []
  }
}

async function loadProvinces() {
  loadingProvinces.value = true
  try {
    provinces.value = await fetchProvinces()
  } catch {
    provinces.value = []
  } finally {
    loadingProvinces.value = false
  }
}

async function loadDistricts(provinceId: number) {
  loadingDistricts.value = true
  districts.value = []
  form.value.district_id = null
  try {
    districts.value = await fetchDistricts(provinceId)
  } catch {
    districts.value = []
  } finally {
    loadingDistricts.value = false
  }
}

function validate(): boolean {
  const e: Record<string, string> = {}
  if (!form.value.name.trim()) e.name = 'Round name is required.'
  if (!form.value.campaign_id) e.campaign_id = 'Campaign is required.'
  if (form.value.start_date && form.value.end_date && form.value.end_date < form.value.start_date) {
    e.end_date = 'End date must be after start date.'
  }
  if (Number(form.value.quorum) < 0) e.quorum = 'Quorum cannot be negative.'
  if (Number(form.value.pass_threshold) < 0 || Number(form.value.pass_threshold) > 100) {
    e.pass_threshold = 'Pass threshold must be between 0 and 100.'
  }
  errors.value = e
  return Object.values(e).every((v) => !v)
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      errors.value = {}
      loadCampaigns()
      loadProvinces()
      if (props.round) {
        isEditing.value = true
        form.value = {
          name: props.round.name,
          campaign_id: props.round.campaign_id,
          voting_method: props.round.voting_method,
          province_id: props.round.province_id,
          district_id: props.round.district_id,
          start_date: props.round.start_date ?? '',
          end_date: props.round.end_date ?? '',
          quorum: String(props.round.quorum),
          pass_threshold: String(props.round.pass_threshold),
          waitlist_cap: String(props.round.waitlist_cap),
          total_members: String(props.round.total_members),
        }
        // Load districts if province is set
        if (props.round.province_id) {
          loadDistricts(props.round.province_id)
        }
      } else {
        isEditing.value = false
        form.value = {
          name: '',
          campaign_id: props.campaignId ?? 0,
          voting_method: 'Majority',
          province_id: null,
          district_id: null,
          start_date: '',
          end_date: '',
          quorum: '0',
          pass_threshold: '50',
          waitlist_cap: '0',
          total_members: '0',
        }
        districts.value = []
      }
    }
  },
)

watch(() => form.value.province_id, (id) => {
  if (id) {
    loadDistricts(id)
  } else {
    districts.value = []
    form.value.district_id = null
  }
})

async function saveRound() {
  if (!validate()) return
  saving.value = true
  try {
    const payload = {
      name: form.value.name,
      campaign_id: form.value.campaign_id,
      voting_method: form.value.voting_method,
      province_id: form.value.province_id,
      district_id: form.value.district_id,
      start_date: form.value.start_date || null,
      end_date: form.value.end_date || null,
      quorum: Number(form.value.quorum),
      pass_threshold: Number(form.value.pass_threshold),
      waitlist_cap: Number(form.value.waitlist_cap),
      total_members: Number(form.value.total_members),
    }
    let saved: VotingRound
    if (isEditing.value && props.round) {
      saved = await updateRound(props.round.id, payload)
    } else {
      saved = await createRound(payload)
    }
    emit('saved', saved)
    closeModal()
  } catch (err: any) {
    errors.value = { form: err?.response?.data?.message ?? 'Failed to save round' }
  } finally {
    saving.value = false
  }
}

function closeModal() {
  emit('close')
}
</script>

<template>
  <BaseModal
    :model-value="visible"
    :title="isEditing ? 'Edit Voting Round' : 'Create Voting Round'"
    width="640px"
    destroy-on-close
    @update:model-value="closeModal"
  >
    <form @submit.prevent="saveRound" class="space-y-5" id="round-form">
      <p v-if="errors.form" class="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
        {{ errors.form }}
      </p>

      <BaseInput
        v-model="form.name"
        label="Round Name *"
        type="text"
        placeholder="e.g. Selection Round 1"
        name="name"
      />
      <p v-if="errors.name" class="-mt-3 text-xs text-red-500">{{ errors.name }}</p>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <div class="space-y-1.5">
            <label class="font-mono text-[11px] font-medium uppercase tracking-wider text-slate-400">Campaign</label>
            <div
              class="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600"
            >
              <svg class="h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              <span v-if="activeCampaign" class="font-medium text-slate-800">
                {{ activeCampaign.name }}
              </span>
              <span v-else class="text-slate-400">No active campaign found</span>
            </div>
          </div>
          <p v-if="errors.campaign_id" class="mt-1 text-xs text-red-500">{{ errors.campaign_id }}</p>
        </div>
        <div>
          <BaseSelect
            v-model="form.voting_method"
            label="Voting Method"
            :options="[
              { value: 'Majority', label: 'Majority' },
              { value: 'Weighted', label: 'Weighted' },
            ]"
          />
        </div>
      </div>

      <!-- Province and District -->
      <div class="grid grid-cols-2 gap-4">
        <div>
          <BaseSelect
            v-model="form.province_id"
            label="Province"
            :options="provinceOptions"
            :loading="loadingProvinces"
            placeholder="Select province"
          />
        </div>
        <div>
          <BaseSelect
            v-model="form.district_id"
            label="District"
            :options="districtOptions"
            :loading="loadingDistricts"
            :disabled="!form.province_id"
            placeholder="Select district"
          />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <BaseInput
            v-model="form.start_date"
            label="Start Date"
            type="date"
            name="start_date"
            :min="today"
          />
        </div>
        <div>
          <BaseInput
            v-model="form.end_date"
            label="End Date"
            type="date"
            name="end_date"
          />
          <p v-if="errors.end_date" class="mt-1 text-xs text-red-500">{{ errors.end_date }}</p>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <BaseInput
          v-model="form.quorum"
          label="Quorum"
          type="number"
          min="0"
          name="quorum"
        />
        <BaseInput
          v-model="form.total_members"
          label="Total Members"
          type="number"
          min="0"
          name="total_members"
        />
      </div>

      <div class="grid grid-cols-2 gap-4">
        <div>
          <BaseInput
            v-model="form.pass_threshold"
            label="Pass Threshold (%)"
            type="number"
            min="0"
            max="100"
            name="pass_threshold"
          />
          <p v-if="errors.pass_threshold" class="mt-1 text-xs text-red-500">{{ errors.pass_threshold }}</p>
        </div>
        <BaseInput
          v-model="form.waitlist_cap"
          label="Waitlist Cap"
          type="number"
          min="0"
          name="waitlist_cap"
        />
      </div>
    </form>

    <template #footer>
      <div class="flex items-center justify-end gap-3">
        <BaseButton
          type="button"
          variant="secondary"
          class="!w-auto !rounded !px-4 !py-2 text-sm font-medium"
          @click="closeModal"
        >
          Cancel
        </BaseButton>
        <BaseButton
          type="button"
          variant="primary"
          @click="saveRound"
          class="!w-auto !rounded !px-4 !py-2 text-sm font-medium"
          :loading="saving"
          :disabled="saving"
        >
          {{ isEditing ? 'Save Changes' : 'Create Round' }}
        </BaseButton>
      </div>
    </template>
  </BaseModal>
</template>
