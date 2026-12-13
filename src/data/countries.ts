import type { ContinentId, CountryMeta } from '../types/radio';

/**
 * Mapping complet des pays de world-atlas/countries-110m.json (ISO numérique -> ISO2 + métadonnées FR)
 */
const NUMERIC_TO_ISO2: Record<string, string> = {
  '004': 'AF', '008': 'AL', '012': 'DZ', '024': 'AO', '031': 'AZ', '032': 'AR',
  '036': 'AU', '040': 'AT', '044': 'BS', '050': 'BD', '051': 'AM', '056': 'BE',
  '064': 'BT', '068': 'BO', '070': 'BA', '072': 'BW', '076': 'BR', '084': 'BZ',
  '090': 'SB', '096': 'BN', '100': 'BG', '104': 'MM', '108': 'BI', '112': 'BY',
  '116': 'KH', '120': 'CM', '124': 'CA', '140': 'CF', '144': 'LK', '148': 'TD',
  '152': 'CL', '156': 'CN', '158': 'TW', '170': 'CO', '178': 'CG', '180': 'CD',
  '188': 'CR', '191': 'HR', '192': 'CU', '196': 'CY', '203': 'CZ', '204': 'BJ',
  '208': 'DK', '214': 'DO', '218': 'EC', '222': 'SV', '226': 'GQ', '231': 'ET',
  '232': 'ER', '233': 'EE', '238': 'FK', '242': 'FJ', '246': 'FI', '250': 'FR',
  '260': 'TF', '262': 'DJ', '266': 'GA', '268': 'GE', '270': 'GM', '275': 'PS',
  '276': 'DE', '288': 'GH', '300': 'GR', '304': 'GL', '320': 'GT', '324': 'GN',
  '328': 'GY', '332': 'HT', '340': 'HN', '348': 'HU', '352': 'IS', '356': 'IN',
  '360': 'ID', '364': 'IR', '368': 'IQ', '372': 'IE', '376': 'IL', '380': 'IT',
  '384': 'CI', '388': 'JM', '392': 'JP', '398': 'KZ', '400': 'JO', '404': 'KE',
  '408': 'KP', '410': 'KR', '414': 'KW', '417': 'KG', '418': 'LA', '422': 'LB',
  '426': 'LS', '428': 'LV', '430': 'LR', '434': 'LY', '440': 'LT', '442': 'LU',
  '450': 'MG', '454': 'MW', '458': 'MY', '466': 'ML', '478': 'MR', '484': 'MX',
  '496': 'MN', '498': 'MD', '499': 'ME', '504': 'MA', '508': 'MZ', '512': 'OM',
  '516': 'NA', '524': 'NP', '528': 'NL', '540': 'NC', '548': 'VU', '554': 'NZ',
  '558': 'NI', '562': 'NE', '566': 'NG', '578': 'NO', '586': 'PK', '591': 'PA',
  '598': 'PG', '600': 'PY', '604': 'PE', '608': 'PH', '616': 'PL', '620': 'PT',
  '624': 'GW', '626': 'TL', '630': 'PR', '634': 'QA', '642': 'RO', '643': 'RU',
  '646': 'RW', '682': 'SA', '686': 'SN', '688': 'RS', '694': 'SL', '703': 'SK',
  '704': 'VN', '705': 'SI', '706': 'SO', '710': 'ZA', '716': 'ZW', '724': 'ES',
  '728': 'SS', '729': 'SD', '732': 'MA', // Regroupement géographique continu au Maroc
  '740': 'SR', '748': 'SZ', '752': 'SE', '756': 'CH', '760': 'SY', '762': 'TJ',
  '764': 'TH', '768': 'TG', '780': 'TT', '784': 'AE', '788': 'TN', '792': 'TR',
  '795': 'TM', '800': 'UG', '804': 'UA', '807': 'MK', '818': 'EG', '826': 'GB',
  '834': 'TZ', '840': 'US', '854': 'BF', '858': 'UY', '860': 'UZ', '862': 'VE',
  '887': 'YE', '894': 'ZM', '010': 'AQ',
};

export const FEATURED_COUNTRIES: CountryMeta[] = [
  { isoNumeric: '504', iso2: 'MA', nameFr: 'Maroc', nameEn: 'Morocco', capital: 'Rabat', lat: 31.79, lon: -7.09, continent: 'africa', timeZone: 'Africa/Casablanca' },
  { isoNumeric: '724', iso2: 'ES', nameFr: 'Espagne', nameEn: 'Spain', capital: 'Madrid', lat: 40.42, lon: -3.70, continent: 'europe', timeZone: 'Europe/Madrid' },
  { isoNumeric: '250', iso2: 'FR', nameFr: 'France', nameEn: 'France', capital: 'Paris', lat: 46.60, lon: 2.21, continent: 'europe', timeZone: 'Europe/Paris' },
  { isoNumeric: '056', iso2: 'BE', nameFr: 'Belgique', nameEn: 'Belgium', capital: 'Bruxelles', lat: 50.85, lon: 4.35, continent: 'europe', timeZone: 'Europe/Brussels' },
  { isoNumeric: '756', iso2: 'CH', nameFr: 'Suisse', nameEn: 'Switzerland', capital: 'Berne', lat: 46.82, lon: 8.23, continent: 'europe', timeZone: 'Europe/Zurich' },
  { isoNumeric: '826', iso2: 'GB', nameFr: 'Royaume-Uni', nameEn: 'United Kingdom', capital: 'Londres', lat: 54.00, lon: -2.00, continent: 'europe', timeZone: 'Europe/London' },
  { isoNumeric: '276', iso2: 'DE', nameFr: 'Allemagne', nameEn: 'Germany', capital: 'Berlin', lat: 51.17, lon: 10.45, continent: 'europe', timeZone: 'Europe/Berlin' },
  { isoNumeric: '380', iso2: 'IT', nameFr: 'Italie', nameEn: 'Italy', capital: 'Rome', lat: 41.87, lon: 12.57, continent: 'europe', timeZone: 'Europe/Rome' },
  { isoNumeric: '620', iso2: 'PT', nameFr: 'Portugal', nameEn: 'Portugal', capital: 'Lisbonne', lat: 39.40, lon: -8.22, continent: 'europe', timeZone: 'Europe/Lisbon' },
  { isoNumeric: '528', iso2: 'NL', nameFr: 'Pays-Bas', nameEn: 'Netherlands', capital: 'Amsterdam', lat: 52.13, lon: 5.29, continent: 'europe', timeZone: 'Europe/Amsterdam' },
  { isoNumeric: '752', iso2: 'SE', nameFr: 'Suède', nameEn: 'Sweden', capital: 'Stockholm', lat: 60.13, lon: 18.64, continent: 'europe', timeZone: 'Europe/Stockholm' },
  { isoNumeric: '616', iso2: 'PL', nameFr: 'Pologne', nameEn: 'Poland', capital: 'Varsovie', lat: 51.92, lon: 19.15, continent: 'europe', timeZone: 'Europe/Warsaw' },
  { isoNumeric: '012', iso2: 'DZ', nameFr: 'Algérie', nameEn: 'Algeria', capital: 'Alger', lat: 28.03, lon: 1.66, continent: 'africa', timeZone: 'Africa/Algiers' },
  { isoNumeric: '788', iso2: 'TN', nameFr: 'Tunisie', nameEn: 'Tunisia', capital: 'Tunis', lat: 33.89, lon: 9.54, continent: 'africa', timeZone: 'Africa/Tunis' },
  { isoNumeric: '686', iso2: 'SN', nameFr: 'Sénégal', nameEn: 'Senegal', capital: 'Dakar', lat: 14.50, lon: -14.45, continent: 'africa', timeZone: 'Africa/Dakar' },
  { isoNumeric: '384', iso2: 'CI', nameFr: "Côte d'Ivoire", nameEn: "Côte d'Ivoire", capital: 'Yamoussoukro', lat: 7.54, lon: -5.55, continent: 'africa', timeZone: 'Africa/Abidjan' },
  { isoNumeric: '818', iso2: 'EG', nameFr: 'Égypte', nameEn: 'Egypt', capital: 'Le Caire', lat: 26.82, lon: 30.80, continent: 'africa', timeZone: 'Africa/Cairo' },
  { isoNumeric: '710', iso2: 'ZA', nameFr: 'Afrique du Sud', nameEn: 'South Africa', capital: 'Pretoria', lat: -30.56, lon: 22.94, continent: 'africa', timeZone: 'Africa/Johannesburg' },
  { isoNumeric: '840', iso2: 'US', nameFr: 'États-Unis', nameEn: 'United States', capital: 'Washington', lat: 38.90, lon: -97.00, continent: 'americas', timeZone: 'America/New_York' },
  { isoNumeric: '124', iso2: 'CA', nameFr: 'Canada', nameEn: 'Canada', capital: 'Ottawa', lat: 56.13, lon: -106.35, continent: 'americas', timeZone: 'America/Toronto' },
  { isoNumeric: '076', iso2: 'BR', nameFr: 'Brésil', nameEn: 'Brazil', capital: 'Brasília', lat: -14.24, lon: -51.93, continent: 'americas', timeZone: 'America/Sao_Paulo' },
  { isoNumeric: '032', iso2: 'AR', nameFr: 'Argentine', nameEn: 'Argentina', capital: 'Buenos Aires', lat: -38.42, lon: -63.62, continent: 'americas', timeZone: 'America/Argentina/Buenos_Aires' },
  { isoNumeric: '484', iso2: 'MX', nameFr: 'Mexique', nameEn: 'Mexico', capital: 'Mexico', lat: 23.63, lon: -102.55, continent: 'americas', timeZone: 'America/Mexico_City' },
  { isoNumeric: '392', iso2: 'JP', nameFr: 'Japon', nameEn: 'Japan', capital: 'Tokyo', lat: 36.20, lon: 138.25, continent: 'asia', timeZone: 'Asia/Tokyo' },
  { isoNumeric: '410', iso2: 'KR', nameFr: 'Corée du Sud', nameEn: 'South Korea', capital: 'Séoul', lat: 35.91, lon: 127.77, continent: 'asia', timeZone: 'Asia/Seoul' },
  { isoNumeric: '356', iso2: 'IN', nameFr: 'Inde', nameEn: 'India', capital: 'New Delhi', lat: 20.59, lon: 78.96, continent: 'asia', timeZone: 'Asia/Kolkata' },
  { isoNumeric: '792', iso2: 'TR', nameFr: 'Turquie', nameEn: 'Turkey', capital: 'Ankara', lat: 38.96, lon: 35.24, continent: 'asia', timeZone: 'Europe/Istanbul' },
  { isoNumeric: '784', iso2: 'AE', nameFr: 'Émirats arabes unis', nameEn: 'United Arab Emirates', capital: 'Abou Dabi', lat: 23.42, lon: 53.85, continent: 'asia', timeZone: 'Asia/Dubai' },
  { isoNumeric: '682', iso2: 'SA', nameFr: 'Arabie saoudite', nameEn: 'Saudi Arabia', capital: 'Riyad', lat: 23.89, lon: 45.08, continent: 'asia', timeZone: 'Asia/Riyadh' },
  { isoNumeric: '036', iso2: 'AU', nameFr: 'Australie', nameEn: 'Australia', capital: 'Canberra', lat: -25.27, lon: 133.78, continent: 'oceania', timeZone: 'Australia/Sydney' },
];

const FEATURED_BY_ISO2 = new Map(FEATURED_COUNTRIES.map((c) => [c.iso2, c]));

let frRegionDisplay: Intl.DisplayNames | null = null;
try {
  frRegionDisplay = new Intl.DisplayNames(['fr'], { type: 'region' });
} catch {
  frRegionDisplay = null;
}

export function getIso2FromNumeric(isoNumeric: string | undefined, fallbackName?: string): string | null {
  if (isoNumeric && NUMERIC_TO_ISO2[isoNumeric]) {
    return NUMERIC_TO_ISO2[isoNumeric];
  }
  if (fallbackName) {
    const lower = fallbackName.toLowerCase();
    if (lower.includes('kosovo')) return 'XK';
    if (lower.includes('cyprus')) return 'CY';
    if (lower.includes('somaliland')) return 'SO';
  }
  return null;
}

export function getCountryNameFr(iso2: string, fallbackEn?: string): string {
  const featured = FEATURED_BY_ISO2.get(iso2.toUpperCase());
  if (featured) return featured.nameFr;
  if (frRegionDisplay) {
    try {
      const label = frRegionDisplay.of(iso2.toUpperCase());
      if (label) return label;
    } catch {
      // Ignore invalid region code
    }
  }
  return fallbackEn ?? iso2;
}

export function getFeaturedCountry(iso2: string): CountryMeta | undefined {
  return FEATURED_BY_ISO2.get(iso2.toUpperCase());
}

export function getCountryFlag(iso2: string): string {
  const clean = iso2.toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return '🌐';
  const codePoints = clean.split('').map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

export function getLocalTimeForCountry(iso2: string, lon: number): string {
  const featured = FEATURED_BY_ISO2.get(iso2.toUpperCase());
  if (featured?.timeZone) {
    try {
      return new Intl.DateTimeFormat('fr-FR', {
        timeZone: featured.timeZone,
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date());
    } catch {
      // Fallback to longitude offset
    }
  }
  const offsetHours = Math.round(lon / 15);
  const now = new Date();
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const local = new Date(utcMs + offsetHours * 3600000);
  return local.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export const CONTINENT_LABELS: Record<ContinentId, string> = {
  all: 'Monde',
  africa: 'Afrique',
  europe: 'Europe',
  americas: 'Amériques',
  asia: 'Asie',
  oceania: 'Océanie',
};
