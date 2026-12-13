import { getCountryNameFr } from '../data/countries';
import { CURATED_NEWS_RADIOS } from '../data/newsRadios';
import type { RadioStation } from '../types/radio';

interface RadioBrowserStationRaw {
  stationuuid: string;
  name: string;
  url_resolved: string;
  homepage?: string;
  countrycode: string;
  state?: string;
  language?: string;
  tags?: string;
  codec?: string;
  bitrate?: number;
  votes?: number;
}

const API_MIRRORS = [
  'https://de1.api.radio-browser.info',
  'https://fr1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

const NEWS_TAG_QUERIES = ['news', 'noticias', 'information', 'talk'];

// Exclure explicitement les flux purement musicaux ou non-actualité
const MUSIC_EXCLUSION_REGEX =
  /\b(quran|coran|islamic|religious|hits|top\s*40|pop\s*music|hip-hop|rap|techno|house|trance|jazz|chill|lounge|metal|punk|reggae|salsa|cumbia|tarab|chaabi|classical|folk)\b/i;

const NEWS_AFFIRMATION_REGEX =
  /\b(news|info|informaci[oó]n|actualit|noticias|haber|not[ií]cias|nieuws|nachrichten|giornale|talk|politic|econom|business|public\s*radio|presse)\b/i;

const stationCache = new Map<string, RadioStation[]>();

function detectLanguageGroup(langRaw: string): RadioStation['languageGroup'] {
  const l = langRaw.toLowerCase();
  if (l.includes('french') || l.includes('français') || l.includes('francais')) return 'fr';
  if (l.includes('spanish') || l.includes('español') || l.includes('castellano') || l.includes('catalan')) return 'es';
  if (l.includes('english') || l.includes('anglais')) return 'en';
  if (l.includes('arabic') || l.includes('arabe')) return 'ar';
  if (l.includes('german') || l.includes('deutsch') || l.includes('allemand')) return 'de';
  if (l.includes('portuguese') || l.includes('portugu')) return 'pt';
  if (l.includes('italian') || l.includes('italiano')) return 'it';
  return 'other';
}

function formatLanguageLabel(langRaw: string): string {
  const clean = langRaw.trim();
  if (!clean) return 'Langue locale';
  const group = detectLanguageGroup(clean);
  if (group === 'fr') return clean.toLowerCase().includes('arab') ? 'Français / Arabe' : 'Français';
  if (group === 'es') return 'Espagnol';
  if (group === 'en') return 'Anglais';
  if (group === 'ar') return 'Arabe';
  if (group === 'de') return 'Allemand';
  if (group === 'pt') return 'Portugais';
  if (group === 'it') return 'Italien';
  const first = clean.split(',')[0]?.trim() || 'Langue locale';
  return first.charAt(0).toUpperCase() + first.slice(1);
}

function buildEditorialDescription(
  raw: RadioBrowserStationRaw,
  countryNameFr: string,
  langLabel: string
): { description: string; editorialFocus: string } {
  const city = raw.state?.trim() ? `basée à ${raw.state.trim()}` : `émettant depuis ${countryNameFr}`;
  const isTalk = /\btalk|débat|opinion\b/i.test(`${raw.name} ${raw.tags ?? ''}`);
  const isBiz = /\beconom|business|financ\b/i.test(`${raw.name} ${raw.tags ?? ''}`);

  const focusParts = ['Actualités'];
  if (isBiz) focusParts.push('Économie');
  else if (isTalk) focusParts.push('Débats & Analyses');
  else focusParts.push('Information locale & internationale');
  focusParts.push(langLabel);

  const description = `${raw.name.trim()} est une station d'actualité et d'information ${city}. Elle diffuse en ${langLabel.toLowerCase()} des bulletins d'information, des chroniques de terrain et le suivi de la vie publique en direct.`;

  return {
    description,
    editorialFocus: focusParts.join(' · '),
  };
}

async function fetchFromMirrors(path: string, signal?: AbortSignal): Promise<RadioBrowserStationRaw[]> {
  for (const base of API_MIRRORS) {
    try {
      const res = await fetch(`${base}${path}`, {
        signal,
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) continue;
      const data = (await res.json()) as RadioBrowserStationRaw[];
      if (Array.isArray(data)) return data;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') throw err;
      // Continuer vers le miroir suivant
    }
  }
  return [];
}

function mapRawToStation(raw: RadioBrowserStationRaw, countryNameFr: string): RadioStation {
  const langLabel = formatLanguageLabel(raw.language ?? '');
  const { description, editorialFocus } = buildEditorialDescription(raw, countryNameFr, langLabel);
  const rawTags = (raw.tags ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && t.length <= 20)
    .slice(0, 3);

  return {
    id: `rb-${raw.stationuuid}`,
    name: raw.name.trim(),
    countryCode: raw.countrycode.toUpperCase(),
    countryNameFr,
    city: raw.state?.trim() || countryNameFr,
    language: langLabel,
    languageGroup: detectLanguageGroup(raw.language ?? ''),
    streamUrl: raw.url_resolved,
    website: raw.homepage?.startsWith('https://') ? raw.homepage : undefined,
    bitrate: raw.bitrate && raw.bitrate > 0 ? raw.bitrate : 128,
    codec: (raw.codec || 'MP3').toUpperCase(),
    description,
    editorialFocus,
    tags: rawTags.length > 0 ? rawTags : ['Actualités', 'Information'],
    isCurated: false,
  };
}

function isValidNewsStream(raw: RadioBrowserStationRaw): boolean {
  if (!raw.url_resolved || !raw.url_resolved.startsWith('https://')) return false;
  if (!raw.name || raw.name.trim().length < 2) return false;

  const combined = `${raw.name} ${raw.tags ?? ''}`;
  const hasExplicitNews = NEWS_AFFIRMATION_REGEX.test(combined);
  if (!hasExplicitNews) return false;
  if (MUSIC_EXCLUSION_REGEX.test(raw.tags ?? '') && !/\b(news|noticias|info)\b/i.test(raw.name)) {
    return false;
  }
  return true;
}

export async function fetchNewsRadiosByCountry(
  countryCode: string,
  signal?: AbortSignal
): Promise<RadioStation[]> {
  const iso2 = countryCode.toUpperCase();
  if (stationCache.has(iso2)) {
    return stationCache.get(iso2)!;
  }

  const curated = CURATED_NEWS_RADIOS[iso2] ?? [];
  const countryNameFr = getCountryNameFr(iso2);
  const collected: RadioStation[] = [...curated];
  const seenNames = new Set(curated.map((s) => s.name.toLowerCase().replace(/[^a-z0-9]/g, '')));
  const seenUrls = new Set(curated.map((s) => s.streamUrl));

  try {
    // Interroger l'API Radio Browser par tags d'actualité en parallèle (strictement HTTPS)
    const queries = NEWS_TAG_QUERIES.slice(0, curated.length >= 3 ? 2 : 4);
    const results = await Promise.all(
      queries.map((tag) =>
        fetchFromMirrors(
          `/json/stations/search?countrycode=${encodeURIComponent(iso2)}&tag=${encodeURIComponent(
            tag
          )}&hidebroken=true&order=votes&reverse=true&limit=12`,
          signal
        )
      )
    );

    for (const batch of results) {
      for (const raw of batch) {
        if (!isValidNewsStream(raw)) continue;
        const normName = raw.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seenNames.has(normName) || seenUrls.has(raw.url_resolved)) continue;
        seenNames.add(normName);
        seenUrls.add(raw.url_resolved);
        collected.push(mapRawToStation(raw, countryNameFr));
        if (collected.length >= 10) break;
      }
      if (collected.length >= 10) break;
    }

    // Si aucun flux trouvé via tags stricts pour un petit pays, élargir par nom/talk sécurisé
    if (collected.length === 0) {
      const fallbackBatch = await fetchFromMirrors(
        `/json/stations/search?countrycode=${encodeURIComponent(iso2)}&hidebroken=true&order=votes&reverse=true&limit=25`,
        signal
      );
      for (const raw of fallbackBatch) {
        if (!isValidNewsStream(raw)) continue;
        const normName = raw.name.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (seenNames.has(normName) || seenUrls.has(raw.url_resolved)) continue;
        seenNames.add(normName);
        seenUrls.add(raw.url_resolved);
        collected.push(mapRawToStation(raw, countryNameFr));
        if (collected.length >= 8) break;
      }
    }
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    // En cas d'indisponibilité réseau, retourner les stations curatées sans bloquer
  }

  // Toujours prioriser le français en premier si le pays est francophone ou bilingue (ex: Maroc)
  stationCache.set(iso2, collected);
  return collected;
}
