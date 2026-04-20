import type { TomatoServer } from '@/types/index';

const TOMATO_URL = 'https://raw.githubusercontent.com/bmlt-enabled/tomato/master/rootServerList.json';

export async function fetchTomatoServers(): Promise<TomatoServer[]> {
  const response = await fetch(TOMATO_URL);
  if (!response.ok) {
    throw new Error(`Failed to load Tomato server list: ${response.status}`);
  }
  const data = (await response.json()) as TomatoServer[];
  return data.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}
