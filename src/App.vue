<script setup>
  import { ref, computed, onMounted, onBeforeUnmount } from "vue";
  import { fetchActivities } from "./activities.js";

  const spaceId = ref("");
  const managementToken = ref("");
  const activities = ref([]);
  const loading = ref(false);
  const fetchedOnce = ref(false);

  const filters = ref({
    event: [],
    object_id: [],
    user: [],
    trackable_name: [],
  });

  const openFilter = ref(null);
  const filterPosition = ref({ top: 0, left: 0 });

  function toggleFilter(name, event) {
    if (openFilter.value === name) {
      openFilter.value = null;
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();

    filterPosition.value = {
      top: rect.bottom + 8,
      left: rect.left,
    };

    openFilter.value = name;
  }

  function closeFilters() {
    openFilter.value = null;
  }

  function clearAllFilters() {
    filters.value = {
      event: [],
      object_id: [],
      user: [],
      trackable_name: [],
    };
  }

  function handleClickOutside(e) {
    if (!e.target.closest(".filter-wrapper") && !e.target.closest(".filter-dialog")) {
      closeFilters();
    }
  }

  onMounted(() => {
    document.addEventListener("click", handleClickOutside);
  });

  onBeforeUnmount(() => {
    document.removeEventListener("click", handleClickOutside);
  });

  async function loadActivities() {
    loading.value = true;
    fetchedOnce.value = false;
    activities.value = [];

    clearAllFilters();

    try {
      const rawActivities = await fetchActivities(
        spaceId.value,
        managementToken.value
      );

      activities.value = rawActivities.map(item => ({
        id: item.activity.id,
        event: item.activity.key,
        object_id: String(item.activity.trackable_id),
        created_at: new Date(item.activity.created_at).toLocaleString(),
        user: item.user?.friendly_name || item.user?.email || "unknown",
        trackable_name:
          item.trackable?.name ||
          item.trackable?.asset_name ||
          item.trackable?.component_name ||
          item.trackable?.slug ||
          "unknown item",
      }));
    } catch (err) {
      console.error("Failed to fetch activities:", err);
    }

    loading.value = false;
    fetchedOnce.value = true;
  }

  /* ---------- Filtering logic ---------- */

  function applyFiltersExcept(exceptKey) {
    return activities.value.filter(a => {
      return Object.keys(filters.value).every(key => {
        if (key === exceptKey) return true;
        if (filters.value[key].length === 0) return true;
        return filters.value[key].includes(a[key]);
      });
    });
  }

  const eventOptions = computed(() => {
    return [...new Set(applyFiltersExcept("event").map(a => a.event))].sort();
  });

  const objectIdOptions = computed(() => {
    return [...new Set(applyFiltersExcept("object_id").map(a => a.object_id))].sort();
  });

  const userOptions = computed(() => {
    return [...new Set(applyFiltersExcept("user").map(a => a.user))].sort();
  });

  const trackableOptions = computed(() => {
    return [...new Set(applyFiltersExcept("trackable_name").map(a => a.trackable_name))].sort();
  });

  const filteredActivities = computed(() => {
    return activities.value.filter(a => {
      return Object.keys(filters.value).every(key => {
        if (filters.value[key].length === 0) return true;
        return filters.value[key].includes(a[key]);
      });
    });
  });

  function exportToCSV() {
    if (!filteredActivities.value.length) return;

    const headers = [
      "Event",
      "Object ID",
      "User",
      "Created At",
      "Trackable",
    ];

    const rows = filteredActivities.value.map(a => [
      a.event,
      a.object_id,
      a.user,
      a.created_at,
      a.trackable_name,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map(row =>
        row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "activities_export.csv";
    link.click();

    URL.revokeObjectURL(url);
  }
</script>

<template>
  <div class="p-6 flex flex-col items-center">
    <h2 class="text-2xl font-bold mb-6 text-gray-800">
      Activities
    </h2>

    <div class="flex flex-col gap-4 w-full max-w-sm mb-4">
      <input v-model="spaceId" type="text" placeholder="Enter Space ID"
        class="border px-4 py-2 rounded text-sm w-full" />
      <input v-model="managementToken" type="text" placeholder="Enter Personal Access Token"
        class="border px-4 py-2 rounded text-sm w-full" />

      <button @click="loadActivities" class="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 w-full">
        Fetch Activities
      </button>
    </div>

    <div v-if="filteredActivities.length" class="flex gap-4 mb-4">
      <button @click="clearAllFilters" class="text-sm text-blue-600">
        Clear all filters
      </button>

      <button @click="exportToCSV" class="text-sm text-blue-600">
        Export CSV
      </button>
    </div>

    <div v-if="loading" class="text-gray-500">
      Fetching...
    </div>

    <div v-else-if="filteredActivities.length" class="mt-4 w-full max-w-6xl overflow-x-auto">
      <table class="table-auto border w-full text-sm">
        <thead class="bg-gray-200">
          <tr>
            <!-- Event -->
            <th class="border px-3 py-2 text-center">
              Event
              <span class="filter-wrapper inline-block ml-1">
                <button @click.stop="toggleFilter('event', $event)">🔽</button>
              </span>
            </th>

            <!-- Object ID -->
            <th class="border px-3 py-2 text-center">
              Object ID
              <span class="filter-wrapper inline-block ml-1">
                <button @click.stop="toggleFilter('object_id', $event)">🔽</button>
              </span>
            </th>

            <!-- User -->
            <th class="border px-3 py-2 text-center">
              User
              <span class="filter-wrapper inline-block ml-1">
                <button @click.stop="toggleFilter('user', $event)">🔽</button>
              </span>
            </th>

            <!-- Created At -->
            <th class="border px-3 py-2 text-center">
              Created At
            </th>

            <!-- Trackable -->
            <th class="border px-3 py-2 text-center">
              Trackable
              <span class="filter-wrapper inline-block ml-1">
                <button @click.stop="toggleFilter('trackable_name', $event)">🔽</button>
              </span>
            </th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="a in filteredActivities" :key="a.id">
            <td class="border px-3 py-2 text-center">{{ a.event }}</td>
            <td class="border px-3 py-2 text-center">{{ a.object_id }}</td>
            <td class="border px-3 py-2 text-center">{{ a.user }}</td>
            <td class="border px-3 py-2 text-center">{{ a.created_at }}</td>
            <td class="border px-3 py-2 text-center">{{ a.trackable_name }}</td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-else-if="fetchedOnce" class="text-gray-600">
      No activities found
    </div>

    <!-- Filter dialog -->
    <div v-if="openFilter"
      class="filter-dialog fixed z-50 bg-white border rounded shadow-lg w-64 h-72 p-3 overflow-y-auto"
      :style="{ top: filterPosition.top + 'px', left: filterPosition.left + 'px' }">
      <div class="flex justify-between items-center mb-2">
        <span class="text-xs font-semibold capitalize">
          {{ openFilter.replace('_', ' ') }}
        </span>
        <button class="text-xs text-blue-600" @click="filters[openFilter] = []">
          Clear
        </button>
      </div>

      <label v-for="v in
          openFilter === 'event'
            ? eventOptions
            : openFilter === 'object_id'
            ? objectIdOptions
            : openFilter === 'user'
            ? userOptions
            : trackableOptions
        " :key="v" class="flex items-center gap-2 text-xs mb-1">
        <input type="checkbox" :value="v" v-model="filters[openFilter]" />
        {{ v }}
      </label>
    </div>
  </div>
</template>