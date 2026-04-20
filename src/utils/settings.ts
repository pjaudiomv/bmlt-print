import { DEFAULT_SETTINGS, type AppSettings } from '@/types/index';

const STORAGE_KEY = 'bmlt-print:settings:v1';

export function loadSettings(): AppSettings {
  if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS };
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    return normalizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export function clearSettings(): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(STORAGE_KEY);
}

export function exportSettingsAsJsonFile(settings: AppSettings, filename = 'bmlt-print-settings.json'): void {
  const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function importSettingsFromFile(file: File): Promise<AppSettings> {
  const text = await file.text();
  return normalizeSettings(JSON.parse(text));
}

function normalizeSettings(raw: unknown): AppSettings {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const candidate = raw as Partial<AppSettings>;
  const filters = {
    venueTypes: Array.isArray(candidate.filters?.venueTypes) ? candidate.filters!.venueTypes.map(Number).filter(Number.isFinite) : [],
    formatIds: Array.isArray(candidate.filters?.formatIds) ? candidate.filters!.formatIds.map(Number).filter(Number.isFinite) : [],
    recursive: typeof candidate.filters?.recursive === 'boolean' ? candidate.filters!.recursive : true
  };
  return {
    version: 1,
    rootURL: typeof candidate.rootURL === 'string' ? candidate.rootURL : '',
    regionId: typeof candidate.regionId === 'string' ? candidate.regionId : '',
    serviceBodyIds: Array.isArray(candidate.serviceBodyIds) ? candidate.serviceBodyIds.map(String) : [],
    filters,
    customContentHtml: typeof candidate.customContentHtml === 'string' ? candidate.customContentHtml : '',
    title: typeof candidate.title === 'string' ? candidate.title : '',
    subtitle: typeof candidate.subtitle === 'string' ? candidate.subtitle : DEFAULT_SETTINGS.subtitle
  };
}
