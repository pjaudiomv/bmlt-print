<script lang="ts">
  import { VenueType, type Format } from 'bmlt-query-client';
  import type { MeetingFilterState } from '@/types/index';

  interface Props {
    formats: Format[];
    loadingFormats: boolean;
    value: MeetingFilterState;
    onChange: (next: MeetingFilterState) => void;
  }

  const { formats, loadingFormats, value, onChange }: Props = $props();

  const venueOptions = [
    { id: VenueType.IN_PERSON, label: 'In-person' },
    { id: VenueType.VIRTUAL, label: 'Virtual' },
    { id: VenueType.HYBRID, label: 'Hybrid' }
  ];

  function toggleVenue(id: number, checked: boolean) {
    const next = checked ? [...value.venueTypes, id] : value.venueTypes.filter((v) => v !== id);
    onChange({ ...value, venueTypes: next });
  }

  function toggleFormat(id: number, checked: boolean) {
    const next = checked ? [...value.formatIds, id] : value.formatIds.filter((v) => v !== id);
    onChange({ ...value, formatIds: next });
  }

  function toggleRecursive(checked: boolean) {
    onChange({ ...value, recursive: checked });
  }

  const sortedFormats = $derived(formats.slice().sort((a, b) => a.key_string.localeCompare(b.key_string)));
</script>

<div class="space-y-5">
  <fieldset>
    <legend class="mb-2 text-sm font-medium text-gray-700">Venue type</legend>
    <div class="flex flex-wrap gap-3">
      {#each venueOptions as opt (opt.id)}
        <label class="flex items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            checked={value.venueTypes.includes(opt.id)}
            onchange={(e) => toggleVenue(opt.id, (e.target as HTMLInputElement).checked)}
          />
          {opt.label}
        </label>
      {/each}
    </div>
    <p class="mt-1 text-xs text-gray-500">Leave empty to include all venue types.</p>
  </fieldset>

  <fieldset>
    <legend class="mb-2 text-sm font-medium text-gray-700">Format codes</legend>
    {#if loadingFormats}
      <p class="text-sm text-gray-500">Loading formats…</p>
    {:else if sortedFormats.length === 0}
      <p class="text-sm text-gray-500">No formats available.</p>
    {:else}
      <div class="grid max-h-48 grid-cols-2 gap-x-4 gap-y-1 overflow-y-auto rounded-md border border-gray-200 p-3 sm:grid-cols-3">
        {#each sortedFormats as fmt (fmt.id)}
          <label class="flex items-start gap-2 text-sm text-gray-700" title={fmt.description_string}>
            <input
              type="checkbox"
              class="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              checked={value.formatIds.includes(Number(fmt.id))}
              onchange={(e) => toggleFormat(Number(fmt.id), (e.target as HTMLInputElement).checked)}
            />
            <span>
              <span class="font-mono font-semibold">{fmt.key_string}</span>
              <span class="text-gray-500"> — {fmt.name_string}</span>
            </span>
          </label>
        {/each}
      </div>
      <p class="mt-1 text-xs text-gray-500">Matches meetings with ANY selected format.</p>
    {/if}
  </fieldset>

  <label class="flex items-center gap-2 text-sm text-gray-700">
    <input
      type="checkbox"
      class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
      checked={value.recursive}
      onchange={(e) => toggleRecursive((e.target as HTMLInputElement).checked)}
    />
    Include meetings from child service bodies (recursive)
  </label>
</div>
