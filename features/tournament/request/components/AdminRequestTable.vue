<template>
  <UTable :data="rows" :columns="cols" hover class="flex-1">
    <template #empty-state>
      <div class="flex flex-col items-center justify-center px-4 py-12">
        <UIcon name="i-heroicons-inbox" class="mb-2 text-4xl text-gray-400" />
        <p class="text-gray-500">لا توجد بطولات متاحة</p>
      </div>
    </template>

    <template #title-cell="{ row }">
      <div class="flex items-center gap-2">
        <ClientOnly>
          <UAvatar size="2xl" :src="row.original.logo" :text="row.original.title[0]" />
        </ClientOnly>
        <p>{{ row.original.title }}</p>
      </div>
    </template>
    <template #createdByUserName-cell="{ row }">
      <UButton
        :label="row.original.createdByUserName ?? '--'"
        variant="ghost"
        :to="'/user/' + row.original.createdByUserId"
        :disabled="!row.original.createdByUserId"
      />
    </template>
    <template #state-cell="{ getValue }">
      <UBadge
        :label="getState(getValue() as string)?.label ?? getValue()"
        size="xl"
        :color="getState(getValue() as string)?.color"
        variant="outline"
      />
    </template>
    <template #type-cell="{ getValue }">
      <UBadge
        :label="getType(getValue() as string)?.label ?? getValue()"
        size="xl"
        :color="getType(getValue() as string)?.color"
        variant="outline"
      />
    </template>

    <template #actions-cell="{ row }">
      <UFieldGroup>
        <UButton icon="i-lucide-eye" :to="'/tournament/request/' + row.original.id" />
        <UButton
          v-if="row.original.state == TournamentRequestState.Pending"
          icon="i-lucide-check"
          color="success"
          :loading="approveLoadingId === row.original.id"
          @click="handelApprove(row.original.id)"
        />
        <UButton
          v-if="row.original.state == TournamentRequestState.Pending"
          icon="i-lucide-x"
          color="error"
          @click="handelReject(row.original.id)"
        />
        <UButton
          v-if="row.original.state == TournamentRequestState.Pending"
          icon="i-lucide-edit-2"
          color="warning"
          :to="'/tournament/request/' + row.original.id + '/update'"
        />
      </UFieldGroup>
    </template>
  </UTable>

  <ApproveCreationRequestModal
    v-model:open="approveModalOpen"
    :add-players-by-qydha="approveAddPlayersByQydha"
    :loading="approveReq.status.value === 'pending'"
    @confirm="handleApproveConfirm"
  />
</template>

<script setup lang="ts">
import {
  TournamentRequestState,
  type ApproveTournamentCreationRequestDto,
  type DetailTournamentRequest,
  type TournamentRequest,
} from "~/features/tournament/models/tournamentRequest";
import { useTournamentRequest } from "~/features/tournament/request/composables/TournamentRequest";
import ApproveCreationRequestModal from "~/features/tournament/request/components/ApproveCreationRequestModal.vue";

const { getTournamentTypeOptions, getTournamnetStateOptions, AdminApproveRequest, AdminRejectRequest } =
  useTournamentRequest();

const props = defineProps<{ items: TournamentRequest[] }>();
const rows = computed(() => props.items);
const stateOptions = getTournamnetStateOptions();
const typeOptions = getTournamentTypeOptions();
const approveReq = AdminApproveRequest();
const rejectReq = AdminRejectRequest();
const { $api } = useNuxtApp();
const toast = useToast();

const approveModalOpen = ref(false);
const approveTargetId = ref<string | null>(null);
const approveAddPlayersByQydha = ref(false);
const approveLoadingId = ref<string | null>(null);

const getState = (value: string): any => {
  const result = stateOptions.find((op) => op.value == value);
  if (!result) return { label: "", value: TournamentRequestState.Pending, color: "warn" };
  return result;
};

const getType = (value: string): any => {
  return typeOptions.find((op) => op.value == value);
};

const cols = computed(() => {
  const result: any[] = [
    {
      accessorKey: "title",
      header: "الاسم ",
    },
    {
      accessorKey: "state",
      header: "الحالة",
    },
    {
      accessorKey: "type",
      header: "النوع",
    },
    {
      accessorKey: "createdByUserName",
      header: "مالك البطوله ",
    },
    {
      id: "actions",
      header: "#",
    },
  ];
  return result;
});

const handelApprove = async (id: string) => {
  approveLoadingId.value = id;
  try {
    const result = await $api<
      DetailTournamentRequest | { data: DetailTournamentRequest }
    >(`/tournaments/creation-requests/${id}`);
    const detail =
      result && typeof result === "object" && "data" in result && !("addPlayersByQydha" in result)
        ? result.data
        : (result as DetailTournamentRequest);
    approveTargetId.value = id;
    approveAddPlayersByQydha.value = !!detail.addPlayersByQydha;
    approveModalOpen.value = true;
  } catch {
    toast.add({
      title: "تعذر تحميل تفاصيل الطلب",
      color: "error",
    });
  } finally {
    approveLoadingId.value = null;
  }
};

const handleApproveConfirm = async (body: ApproveTournamentCreationRequestDto) => {
  if (!approveTargetId.value) return;
  await approveReq.fetchREQ(approveTargetId.value, body);
  if (approveReq.status.value === "success") {
    approveModalOpen.value = false;
    approveTargetId.value = null;
  }
};

const handelReject = async (id: string) => {
  await rejectReq.fetchREQ(id);
};
</script>

<style scoped></style>
