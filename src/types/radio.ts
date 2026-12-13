export type ContinentId =
  | 'all'
  | 'africa'
  | 'europe'
  | 'americas'
  | 'asia'
  | 'oceania';

export interface CountryMeta {
  isoNumeric: string;
  iso2: string;
  nameFr: string;
  nameEn: string;
  capital: string;
  lat: number;
  lon: number;
  continent: Exclude<ContinentId, 'all'>;
  timeZone: string;
}

export interface RadioStation {
  id: string;
  name: string;
  countryCode: string;
  countryNameFr: string;
  city: string;
  frequency?: string;
  language: string;
  languageGroup: 'fr' | 'es' | 'en' | 'ar' | 'de' | 'pt' | 'it' | 'other';
  streamUrl: string;
  fallbackStreamUrl?: string;
  website?: string;
  bitrate: number;
  codec: string;
  description: string;
  editorialFocus: string;
  tags: string[];
  isCurated?: boolean;
}

export type PlaybackStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'error';
