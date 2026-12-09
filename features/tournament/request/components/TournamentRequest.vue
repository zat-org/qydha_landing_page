<template>
  <AppListCard>
    <template #header>
      <AppPageHeader title="طلبات البطولات">
        <template v-if="can(PERMISSIONS.tournamentRequests.create)" #actions>
          <UButton variant="outline" color="primary" icon="i-lucide-calculator" to="/tournament/request/calcaulator"
            label="حاسبة البطولة" class="px-6" />

          <UButton variant="outline" color="primary" :icon="APP_ICONS.info"
            to="/tournament/request/info" label="دليل انشاء البطولة" class="px-6" />

          <AppAddButton to="/tournament/request/add" label="إضافة بطولة جديدة" class="px-6" />
        </template>
        <template #filters>
          <div class="flex flex-col md:flex-row gap-4 items-center w-full">
            <UFormField label="بحث" class="flex-2">
              <AppSearchInput v-model="searchInput" :debounce="400" placeholder="العنوان | الوصف ..." />
            </UFormField>
            <AppSelectFilter
              v-model="filters.state"
              label="الحالة"
              field-class="flex-1"
              :items="stateOptions"
              class="w-full"
              placeholder="تصفية حسب الحالة"
            />
            <AppSelectFilter
              v-model="filters.type"
              label="النوع"
              field-class="flex-1"
              :items="typeOptions"
              class="w-full"
              placeholder="تصفية حسب النوع"
            />
          </div>
        </template>
      </AppPageHeader>
    </template>

    <div class="flex flex-col flex-1">
      <AppLoadingState v-if="status == 'pending'" class="mt-10" />
      <component
        v-else
        :is="
          can(PERMISSIONS.tournamentRequests.review)
            ? AdminRequestTable
            : OrganizerRequestTable
        "
        :items="data?.items ?? []"
      />

      <AppPagination
        v-model:page="filters.pageNumber"
        :total="data?.totalCount"
        :items-per-page="filters.pageSize"
        hide-on-single-page
        wrapper-class="mt-auto"
      />
    </div>
  </AppListCard>
</template>

<script lang="ts" setup>
import AdminRequestTable from "./AdminRequestTable.vue";
import OrganizerRequestTable from "./OrganizerRequestTable.vue";
import type { GetTournamentRequestParams } from "~/features/tournament/models/tournamentRequest";
import { useTournamentRequest } from "~/features/tournament/request/composables/TournamentRequest";

const { can } = usePermissions();

const filters = ref<GetTournamentRequestParams>({
  type: undefined,
  searchToken: undefined,
  state: undefined,
  pageNumber: 1,
  pageSize: 9,
});

const searchInput = ref("");
watch(searchInput, (value) => {
  filters.value.searchToken = value.trim() || undefined;
});

const { getTournamnetStateOptions, getTournamentTypeOptions, AdminGetTournamentRequests } = useTournamentRequest();

const { data, pending, status } = AdminGetTournamentRequests(filters);

const stateOptions = getTournamnetStateOptions()
const typeOptions = getTournamentTypeOptions()
</script>

<style></style>
