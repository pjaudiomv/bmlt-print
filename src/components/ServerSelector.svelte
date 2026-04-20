<script lang="ts">
  import { untrack } from 'svelte';
  import { BmltClient, type ServiceBody } from 'bmlt-query-client';
  import type { AggregatorServer } from '@/types/index';
  import { fetchAggregatorServers } from '@utils/aggregator';

  export interface ServerSelection {
    rootURL: string;
    regionId: string;
    serviceBodyIds: string[];
    serviceBodies: ServiceBody[];
    client: BmltClient;
  }

  interface Props {
    initialRootURL?: string;
    initialRegionId?: string;
    initialServiceBodyIds?: string[];
    onChange: (selection: ServerSelection | null) => void;
  }

  const { initialRootURL = '', initialRegionId = '', initialServiceBodyIds = [], onChange }: Props = $props();

  const seedRootURL = untrack(() => initialRootURL);
  const seedRegionId = untrack(() => initialRegionId);
  const seedServiceBodyIds = untrack(() => [...initialServiceBodyIds]);

  let aggregatorServers = $state<AggregatorServer[]>([]);
  let selectedRootURL = $state(seedRootURL);
  let allServiceBodies = $state<ServiceBody[]>([]);
  let selectedRegionId = $state(seedRegionId);
  let selectedServiceBodyIds = $state<string[]>([...seedServiceBodyIds]);
  let loadingServers = $state(false);
  let loadingBodies = $state(false);
  let errorMessage = $state('');
  let client = $state<BmltClient | null>(null);
  let hydratedInitial = false;

  $effect(() => {
    void init();
  });

  async function init() {
    loadingServers = true;
    errorMessage = '';
    try {
      aggregatorServers = await fetchAggregatorServers();
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Failed to load server list';
    } finally {
      loadingServers = false;
    }

    if (!hydratedInitial && seedRootURL) {
      hydratedInitial = true;
      await loadServiceBodies(seedRootURL);
      emit();
    }
  }

  const regions = $derived(
    allServiceBodies
      .filter((sb) => sb.type === 'RS')
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
  );

  const scopedBodies = $derived.by(() => {
    if (!selectedRegionId) return [] as ServiceBody[];
    const region = allServiceBodies.find((sb) => sb.id === selectedRegionId);
    if (!region) return [];
    return allServiceBodies
      .filter((sb) => sb.id === region.id || sb.parent_id === region.id)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  });

  function emit() {
    if (!client || !selectedRegionId || selectedServiceBodyIds.length === 0) {
      onChange(null);
      return;
    }
    const serviceBodies = allServiceBodies.filter((sb) => selectedServiceBodyIds.includes(sb.id));
    if (serviceBodies.length === 0) {
      onChange(null);
      return;
    }
    onChange({
      rootURL: selectedRootURL,
      regionId: selectedRegionId,
      serviceBodyIds: [...selectedServiceBodyIds],
      serviceBodies,
      client
    });
  }

  async function loadServiceBodies(rootURL: string) {
    loadingBodies = true;
    errorMessage = '';
    try {
      client = new BmltClient({ serverURL: rootURL });
      allServiceBodies = await client.getServiceBodies();
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Failed to load service bodies';
      allServiceBodies = [];
      client = null;
    } finally {
      loadingBodies = false;
    }
  }

  async function handleRootChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value;
    selectedRootURL = value;
    selectedRegionId = '';
    selectedServiceBodyIds = [];
    allServiceBodies = [];
    if (!value) {
      client = null;
      onChange(null);
      return;
    }
    await loadServiceBodies(value);
    emit();
  }

  function handleRegionChange(event: Event) {
    selectedRegionId = (event.target as HTMLSelectElement).value;
    selectedServiceBodyIds = [];
    emit();
  }

  function toggleServiceBody(id: string, checked: boolean) {
    if (checked) {
      if (!selectedServiceBodyIds.includes(id)) {
        selectedServiceBodyIds = [...selectedServiceBodyIds, id];
      }
    } else {
      selectedServiceBodyIds = selectedServiceBodyIds.filter((x) => x !== id);
    }
    emit();
  }

  function selectAllScoped() {
    selectedServiceBodyIds = scopedBodies.map((sb) => sb.id);
    emit();
  }

  function selectNoneScoped() {
    selectedServiceBodyIds = [];
    emit();
  }
</script>

<div class="space-y-4">
  <div>
    <label class="mb-1 block text-sm font-medium text-gray-700" for="root-server">Root Server</label>
    <select
      id="root-server"
      class="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
      value={selectedRootURL}
      onchange={handleRootChange}
      disabled={loadingServers}
    >
      <option value="">{loadingServers ? 'Loading servers…' : 'Select a root server'}</option>
      {#each aggregatorServers as server (server.rootURL)}
        <option value={server.rootURL}>{server.name}</option>
      {/each}
    </select>
  </div>

  {#if selectedRootURL}
    <div>
      <label class="mb-1 block text-sm font-medium text-gray-700" for="region">Region</label>
      <select
        id="region"
        class="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
        value={selectedRegionId}
        onchange={handleRegionChange}
        disabled={loadingBodies || regions.length === 0}
      >
        <option value="">{loadingBodies ? 'Loading service bodies…' : regions.length === 0 ? 'No regions available' : 'Select a region'}</option>
        {#each regions as region (region.id)}
          <option value={region.id}>{region.name}</option>
        {/each}
      </select>
    </div>
  {/if}

  {#if selectedRegionId && scopedBodies.length > 0}
    <div>
      <div class="mb-1 flex items-center justify-between">
        <span class="text-sm font-medium text-gray-700">Service bodies (pick one or more)</span>
        <span class="space-x-2 text-xs">
          <button type="button" class="text-indigo-600 hover:underline" onclick={selectAllScoped}>All</button>
          <button type="button" class="text-indigo-600 hover:underline" onclick={selectNoneScoped}>None</button>
        </span>
      </div>
      <div class="max-h-56 space-y-1 overflow-y-auto rounded-md border border-gray-200 p-3">
        {#each scopedBodies as sb (sb.id)}
          <label class="flex items-start gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              class="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              checked={selectedServiceBodyIds.includes(sb.id)}
              onchange={(e) => toggleServiceBody(sb.id, (e.target as HTMLInputElement).checked)}
            />
            <span>
              {sb.name}
              {#if sb.id === selectedRegionId}
                <span class="text-xs text-gray-500">(Region)</span>
              {/if}
            </span>
          </label>
        {/each}
      </div>
    </div>
  {/if}

  {#if errorMessage}
    <p class="text-sm text-red-600">{errorMessage}</p>
  {/if}
</div>
