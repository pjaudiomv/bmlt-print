import type { AggregatorServer } from '@/types/index';

const AGGREGATOR_URL = 'https://raw.githubusercontent.com/bmlt-enabled/aggregator/refs/heads/main/serverList.json';

interface RawAggregatorServer {
  id: string;
  name: string;
  url: string;
}

export async function fetchAggregatorServers(): Promise<AggregatorServer[]> {
  const response = await fetch(AGGREGATOR_URL);
  if (!response.ok) {
    throw new Error(`Failed to load aggregator server list: ${response.status}`);
  }
  const data = (await response.json()) as RawAggregatorServer[];
  return data.map((raw) => ({ name: raw.name, rootURL: raw.url })).sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}
