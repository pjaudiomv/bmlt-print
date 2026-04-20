<script lang="ts">
  import './app.css';
  import { type Format, type Meeting, type SearchResultsParams } from 'bmlt-query-client';
  import ServerSelector, { type ServerSelection } from '@components/ServerSelector.svelte';
  import MeetingFilters from '@components/MeetingFilters.svelte';
  import RichTextEditor from '@components/RichTextEditor.svelte';
  import SettingsBar from '@components/SettingsBar.svelte';
  import { generateMeetingListPdf } from '@utils/pdfGenerator';
  import { loadSettings, saveSettings } from '@utils/settings';
  import { DEFAULT_SETTINGS, type AppSettings } from '@/types/index';

  let settings = $state<AppSettings>(loadSettings());
  let selection = $state<ServerSelection | null>(null);
  let formats = $state<Format[]>([]);
  let loadingFormats = $state(false);
  let meetings = $state<Meeting[]>([]);
  let loadingMeetings = $state(false);
  let generatingPdf = $state(false);
  let errorMessage = $state('');
  let selectorKey = $state(0);

  $effect(() => {
    saveSettings(settings);
  });

  async function handleSelection(next: ServerSelection | null) {
    meetings = [];
    errorMessage = '';
    selection = next;
    if (!next) {
      formats = [];
      settings = { ...settings, rootURL: '', regionId: '', serviceBodyIds: [] };
      return;
    }

    settings = {
      ...settings,
      rootURL: next.rootURL,
      regionId: next.regionId,
      serviceBodyIds: next.serviceBodyIds
    };

    loadingFormats = true;
    try {
      formats = await next.client.getFormats();
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Failed to load formats';
      formats = [];
    } finally {
      loadingFormats = false;
    }
  }

  async function loadMeetings() {
    if (!selection) return;
    loadingMeetings = true;
    errorMessage = '';
    meetings = [];

    const params: SearchResultsParams = {
      services: selection.serviceBodyIds.map(Number),
      recursive: settings.filters.recursive
    };
    if (settings.filters.venueTypes.length > 0) {
      params.venue_types = settings.filters.venueTypes;
    }
    if (settings.filters.formatIds.length > 0) {
      params.formats = settings.filters.formatIds;
      params.formats_comparison_operator = 'OR';
    }

    try {
      meetings = await selection.client.searchMeetings(params);
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Failed to load meetings';
    } finally {
      loadingMeetings = false;
    }
  }

  async function handleGenerate() {
    if (!selection || meetings.length === 0) return;
    generatingPdf = true;
    errorMessage = '';
    const title = settings.title.trim() || `${selection.serviceBodies.map((sb) => sb.name).join(', ')} Meeting List`;
    try {
      await generateMeetingListPdf({
        meetings,
        formats,
        title,
        subtitle: settings.subtitle.trim() || undefined,
        customContentHtml: settings.customContentHtml
      });
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Failed to generate PDF';
    } finally {
      generatingPdf = false;
    }
  }

  function handleImport(next: AppSettings) {
    settings = next;
    selection = null;
    meetings = [];
    formats = [];
    selectorKey++;
  }

  function handleReset() {
    settings = { ...DEFAULT_SETTINGS };
    selection = null;
    meetings = [];
    formats = [];
    selectorKey++;
  }

  const canGenerate = $derived(meetings.length > 0 && !generatingPdf);
</script>

<main class="min-h-screen bg-gray-50">
  <div class="mx-auto max-w-3xl px-4 py-8">
    <header class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-3xl font-bold text-gray-900">BMLT Print</h1>
        <p class="mt-1 text-sm text-gray-600">Generate a Narcotics Anonymous meeting list PDF from any BMLT root server.</p>
      </div>
    </header>

    <section class="mb-6 rounded-lg bg-white p-6 shadow-sm">
      <div class="mb-4 flex items-center justify-between">
        <h2 class="text-lg font-semibold text-gray-900">Settings</h2>
      </div>
      <SettingsBar {settings} onImport={handleImport} onReset={handleReset} />
    </section>

    <section class="mb-6 rounded-lg bg-white p-6 shadow-sm">
      <h2 class="mb-4 text-lg font-semibold text-gray-900">1. Select server & service bodies</h2>
      {#key selectorKey}
        <ServerSelector initialRootURL={settings.rootURL} initialRegionId={settings.regionId} initialServiceBodyIds={settings.serviceBodyIds} onChange={handleSelection} />
      {/key}
    </section>

    {#if selection}
      <section class="mb-6 rounded-lg bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-lg font-semibold text-gray-900">2. Filters</h2>
        <MeetingFilters {formats} {loadingFormats} value={settings.filters} onChange={(next) => (settings.filters = next)} />
      </section>

      <section class="mb-6 rounded-lg bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-lg font-semibold text-gray-900">3. PDF header & custom content</h2>
        <div class="space-y-3">
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700" for="pdf-title">Title</label>
            <input
              id="pdf-title"
              type="text"
              class="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              placeholder="Defaults to selected service body names"
              bind:value={settings.title}
            />
          </div>
          <div>
            <label class="mb-1 block text-sm font-medium text-gray-700" for="pdf-subtitle">Subtitle</label>
            <input
              id="pdf-subtitle"
              type="text"
              class="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              bind:value={settings.subtitle}
            />
          </div>
          <div>
            <span class="mb-1 block text-sm font-medium text-gray-700">Custom content (optional)</span>
            {#key selectorKey}
              <RichTextEditor value={settings.customContentHtml} onChange={(html) => (settings.customContentHtml = html)} />
            {/key}
          </div>
        </div>
      </section>

      <section class="mb-6 rounded-lg bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-lg font-semibold text-gray-900">4. Fetch meetings</h2>
        <div class="flex items-center gap-3">
          <button
            type="button"
            class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
            onclick={loadMeetings}
            disabled={loadingMeetings}
          >
            {loadingMeetings ? 'Fetching…' : 'Fetch meetings'}
          </button>
          {#if meetings.length > 0}
            <span class="text-sm text-gray-700">{meetings.length} meetings loaded</span>
          {/if}
        </div>
      </section>

      <section class="mb-6 rounded-lg bg-white p-6 shadow-sm">
        <h2 class="mb-4 text-lg font-semibold text-gray-900">5. Generate PDF</h2>
        <button
          type="button"
          class="rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          onclick={handleGenerate}
          disabled={!canGenerate}
        >
          {generatingPdf ? 'Building PDF…' : 'Download PDF'}
        </button>
      </section>
    {/if}

    {#if errorMessage}
      <div class="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{errorMessage}</div>
    {/if}
  </div>
</main>
