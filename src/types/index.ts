export interface AggregatorServer {
  name: string;
  rootURL: string;
}

export interface MeetingFilterState {
  venueTypes: number[];
  formatIds: number[];
  recursive: boolean;
}

export interface AppSettings {
  version: 1;
  rootURL: string;
  regionId: string;
  serviceBodyIds: string[];
  filters: MeetingFilterState;
  customContentHtml: string;
  title: string;
  subtitle: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  version: 1,
  rootURL: '',
  regionId: '',
  serviceBodyIds: [],
  filters: { venueTypes: [], formatIds: [], recursive: true },
  customContentHtml: '',
  title: '',
  subtitle: 'Narcotics Anonymous'
};

export const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
