import { Heart, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CONTINENT_LABELS,
  FEATURED_COUNTRIES,
  getCountryFlag,
} from '../data/countries';
import type { ContinentId, RadioStation } from '../types/radio';
import { getWorldCountries } from '../utils/earthCartography';
import type { SelectedGeoCountry } from './EarthGlobe';

interface CountrySearchModalProps {
  isOpen: boolean;
  initialTab: 'countries' | 'favorites';
  favoriteStations: RadioStation[];
  onSelectCountry: (country: SelectedGeoCountry) => void;
  onSelectFavoriteStation: (station: RadioStation) => void;
  onClose: () => void;
}

export function CountrySearchModal({
  isOpen,
  initialTab,
  favoriteStations,
  onSelectCountry,
  onSelectFavoriteStation,
  onClose,
}: CountrySearchModalProps) {
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState<ContinentId>('all');
  const [activeTab, setActiveTab] = useState<'countries' | 'favorites'>(initialTab);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const allCountries = useMemo(() => {
    const featuredMap = new Map(FEATURED_COUNTRIES.map((c) => [c.iso2, c]));
    const world = getWorldCountries();
    const unique = new Map<string, SelectedGeoCountry & { continent?: ContinentId; isFeatured: boolean }>();

    for (const f of FEATURED_COUNTRIES) {
      unique.set(f.iso2, {
        iso2: f.iso2,
        nameFr: f.nameFr,
        lat: f.lat,
        lon: f.lon,
        continent: f.continent,
        isFeatured: true,
      });
    }

    for (const w of world) {
      if (unique.has(w.iso2)) continue;
      const feat = featuredMap.get(w.iso2);
      unique.set(w.iso2, {
        iso2: w.iso2,
        nameFr: w.nameFr,
        lat: feat ? feat.lat : w.centroid[1],
        lon: feat ? feat.lon : w.centroid[0],
        continent: feat?.continent,
        isFeatured: false,
      });
    }

    return Array.from(unique.values()).sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.nameFr.localeCompare(b.nameFr, 'fr');
    });
  }, []);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allCountries.filter((c) => {
      if (continent !== 'all' && c.continent !== continent) return false;
      if (!q) return true;
      return c.nameFr.toLowerCase().includes(q) || c.iso2.toLowerCase() === q;
    });
  }, [allCountries, continent, query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Explorer les pays et favoris"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[82dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0a101d] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-1 rounded-lg bg-[#121a2d] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('countries')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'countries'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Pays du globe
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('favorites')}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'favorites'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Heart className="h-3.5 w-3.5" />
              <span>Favoris ({favoriteStations.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/8 hover:text-white"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {activeTab === 'countries' ? (
          <>
            <div className="border-b border-white/10 p-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher un pays (Maroc, Espagne, France, Canada...)"
                  className="w-full rounded-xl border border-white/12 bg-[#121a2d] py-2.5 pr-4 pl-10 text-sm text-white placeholder-slate-400 focus:border-sky-400 focus:outline-none"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {(Object.keys(CONTINENT_LABELS) as ContinentId[]).map((cid) => (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => setContinent(cid)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      continent === cid
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:bg-white/8 hover:text-slate-200'
                    }`}
                  >
                    {CONTINENT_LABELS[cid]}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-y-auto p-3 custom-scrollbar">
              {filteredCountries.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">
                  Aucun pays trouvé pour « {query} ».
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {filteredCountries.map((c) => (
                    <button
                      key={c.iso2}
                      type="button"
                      onClick={() => {
                        onSelectCountry({
                          iso2: c.iso2,
                          nameFr: c.nameFr,
                          lat: c.lat,
                          lon: c.lon,
                        });
                        onClose();
                      }}
                      className="flex min-h-[44px] items-center justify-between rounded-xl border border-transparent bg-white/[0.03] px-3 py-2 text-left transition-colors hover:border-sky-400/35 hover:bg-white/[0.07]"
                    >
                      <span className="flex items-center gap-2.5 truncate text-sm font-medium text-slate-100">
                        <span aria-hidden="true">{getCountryFlag(c.iso2)}</span>
                        <span className="truncate">{c.nameFr}</span>
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-400">
                        {c.iso2}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="overflow-y-auto p-4 custom-scrollbar">
            {favoriteStations.length === 0 ? (
              <div className="py-10 text-center">
                <Heart className="mx-auto h-7 w-7 text-slate-600" />
                <p className="mt-2.5 text-sm font-medium text-slate-200">
                  Aucune radio favorite enregistrée
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Cliquez sur le cœur dans le lecteur pour conserver vos stations d&apos;actualité préférées.
                </p>
              </div>
            ) : (
              <ul className="space-y-2">
                {favoriteStations.map((s) => (
                  <li key={s.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectFavoriteStation(s);
                        onClose();
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-left transition-colors hover:border-sky-400/40 hover:bg-white/[0.07]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-sm font-semibold text-white">
                          <span aria-hidden="true">{getCountryFlag(s.countryCode)}</span>
                          <span className="truncate">{s.name}</span>
                        </div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {s.countryNameFr} · {s.language}
                        </div>
                      </div>
                      <span className="text-xs font-medium text-sky-400">Écouter</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
