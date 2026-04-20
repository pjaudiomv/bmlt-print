<script lang="ts">
  import type { AppSettings } from '@/types/index';
  import { exportSettingsAsJsonFile, importSettingsFromFile, clearSettings } from '@utils/settings';

  interface Props {
    settings: AppSettings;
    onImport: (next: AppSettings) => void;
    onReset: () => void;
  }

  const { settings, onImport, onReset }: Props = $props();
  let fileInput = $state<HTMLInputElement | null>(null);
  let importError = $state('');

  function handleExport() {
    exportSettingsAsJsonFile(settings);
  }

  async function handleImport(event: Event) {
    importError = '';
    const target = event.target as HTMLInputElement;
    const file = target.files?.[0];
    if (!file) return;
    try {
      const next = await importSettingsFromFile(file);
      onImport(next);
    } catch (err) {
      importError = err instanceof Error ? err.message : 'Invalid settings file';
    } finally {
      target.value = '';
    }
  }

  function handleReset() {
    if (!window.confirm('Clear saved settings and reset to defaults?')) return;
    clearSettings();
    onReset();
  }
</script>

<div class="flex flex-wrap items-center gap-2">
  <button type="button" class="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50" onclick={handleExport}> Export settings </button>
  <button type="button" class="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50" onclick={() => fileInput?.click()}> Import settings </button>
  <button type="button" class="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50" onclick={handleReset}> Reset </button>
  <input bind:this={fileInput} type="file" accept="application/json,.json" class="hidden" onchange={handleImport} />
  <span class="text-xs text-gray-500">Settings auto-save to this browser.</span>
  {#if importError}
    <span class="text-xs text-red-600">{importError}</span>
  {/if}
</div>
