import {
  Clock,
  ExternalLink,
  Heart,
  Loader2,
  Pause,
  Play,
  Radio,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getCountryFlag, getLocalTimeForCountry } from '../data/countries';
import type { PlaybackStatus, RadioStation } from '../types/radio';

interface StationDrawerProps {
  isOpen: boolean;
  countryNameFr: string;
  countryIso2: string;
  countryLon: number;
  stations: RadioStation[];
  isLoadingStations: boolean;
  currentStation: RadioStation | null;
  playbackStatus: PlaybackStatus;
  favorites: Set<string>;
  languageFilter: string;
  onLanguageFilterChange: (lang: string) => void;
  onSelectStation: (station: RadioStation) => void;
  onToggleFavorite: (stationId: string) => void;
  onClose: () => void;
}

const LANG_LABELS: Record<string, string> = {
  all: 'Toutes',
  fr: 'Français',
  es: 'Espagnol',
  en: 'Anglais',
  ar: 'Arabe',
  de: 'Allemand',
  pt: 'Portugais',
  it: 'Italien',
  other: 'Autres',
};

export function StationDrawer({
  isOpen,
  countryNameFr,
  countryIso2,
  countryLon,
  stations,
  isLoadingStations,
  currentStation,
  playbackStatus,
  favorites,
  languageFilter,
  onLanguageFilterChange,
  onSelectStation,
  onToggleFavorite,
  onClose,
}: StationDrawerProps) {
  const [localTime, setLocalTime] = useState(() =>
    getLocalTimeForCountry(countryIso2, countryLon)
  );

  useEffect(() => {
    setLocalTime(getLocalTimeForCountry(countryIso2, countryLon));
    const timer = window.setInterval(() => {
      setLocalTime(getLocalTimeForCountry(countryIso2, countryLon));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [countryIso2, countryLon]);

  const availableLangGroups = useMemo(() => {
    const groups = new Set<string>();
    stations.forEach((s) => groups.add(s.languageGroup));
    return ['all', ...Array.from(groups)];
  }, [stations]);

  const filteredStations = useMemo(() => {
    if (languageFilter === 'all') return stations;
    return stations.filter((s) => s.languageGroup === languageFilter);
  }, [stations, languageFilter]);

  const presentedStation =
    currentStation && currentStation.countryCode === countryIso2
      ? currentStation
      : filteredStations[0] ?? stations[0] ?? null;

  if (!isOpen) return null;

  return (
    <section
      aria-label={`Radios d'actualité — ${countryNameFr}`}
      className="pointer-events-auto fixed bottom-[86px] left-1/2 z-20 w-[min(960px,95vw)] -translate-x-1/2 sm:bottom-[96px]"
    >
      <div className="overflow-hidden rounded-2xl border border-white/12 bg-[#0a101d]/96 shadow-2xl">
        {/* En-tête Pays + Filtre de langue */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="text-2xl" aria-hidden="true">
              {getCountryFlag(countryIso2)}
            </span>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-display text-base font-semibold text-white sm:text-lg">
                  {countryNameFr}
                </h2>
                <span className="text-xs text-slate-400">·</span>
                <span className="font-mono-tabular flex items-center gap-1 text-xs text-slate-300">
                  <Clock className="h-3.5 w-3.5 text-sky-400" />
                  {localTime}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {isLoadingStations
                  ? 'Recherche des fréquences d’actualité...'
                  : `${stations.length} radio${stations.length > 1 ? 's' : ''} d’actualité et d’information`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {availableLangGroups.length > 2 && (
              <div
                className="flex items-center gap-1 rounded-lg bg-[#121a2d] p-1"
                role="tablist"
                aria-label="Filtrer par langue"
              >
                {availableLangGroups.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    role="tab"
                    aria-selected={languageFilter === lang}
                    onClick={() => onLanguageFilterChange(lang)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      languageFilter === lang
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {LANG_LABELS[lang] ?? lang}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
              aria-label="Fermer le panneau"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Corps : Liste des radios + Présentation détaillée */}
        <div className="grid max-h-[54dvh] grid-cols-1 overflow-y-auto custom-scrollbar md:max-h-[380px] md:grid-cols-12 md:overflow-hidden">
          {/* Colonne gauche : Liste des stations du pays */}
          <div className="border-b border-white/10 p-3 sm:p-4 md:col-span-5 md:max-h-[380px] md:overflow-y-auto md:border-r md:border-b-0 custom-scrollbar">
            {isLoadingStations && stations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
                <p className="mt-2.5 text-xs text-slate-300">
                  Synchronisation des radios d&apos;information...
                </p>
              </div>
            ) : filteredStations.length === 0 ? (
              <div className="py-8 text-center">
                <Radio className="mx-auto h-6 w-6 text-slate-500" />
                <p className="mt-2 text-sm font-medium text-slate-200">
                  Aucune radio d&apos;actualité trouvée pour ce filtre
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {languageFilter !== 'all'
                    ? 'Essayez de sélectionner « Toutes » les langues ou explorez un pays voisin.'
                    : 'Essayez un pays voisin sur le globe (Maroc, Espagne, France, Royaume-Uni...).'}
                </p>
              </div>
            ) : (
              <ul className="space-y-1.5">
                {filteredStations.map((station) => {
                  const isActive = currentStation?.id === station.id;
                  const isPlayingThis = isActive && playbackStatus === 'playing';
                  return (
                    <li key={station.id}>
                      <button
                        type="button"
                        onClick={() => onSelectStation(station)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                          isActive
                            ? 'border-sky-400/50 bg-sky-400/12 text-white'
                            : 'border-transparent bg-white/[0.03] text-slate-200 hover:border-white/10 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-semibold">
                              {station.name}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
                            <span>{station.city}</span>
                            <span aria-hidden="true">·</span>
                            <span>{station.language}</span>
                            {station.frequency && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">{station.frequency}</span>
                              </>
                            )}
                          </div>
                        </div>

                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                            isPlayingThis
                              ? 'bg-sky-400 text-slate-950'
                              : isActive
                                ? 'bg-sky-400/20 text-sky-300'
                                : 'bg-white/5 text-slate-400'
                          }`}
                        >
                          {isPlayingThis ? (
                            <Pause className="h-3.5 w-3.5 fill-current" />
                          ) : (
                            <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Colonne droite : Présentation éditoriale de la radio */}
          <div className="p-4 sm:p-6 md:col-span-7 md:max-h-[380px] md:overflow-y-auto custom-scrollbar">
            {presentedStation ? (
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium text-sky-400">
                      Présentation éditoriale
                    </p>
                    <h3 className="mt-1 font-display text-xl font-semibold text-white">
                      {presentedStation.name}
                    </h3>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span>{presentedStation.city}</span>
                      <span aria-hidden="true">·</span>
                      <span>{presentedStation.language}</span>
                      {presentedStation.frequency && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular text-slate-300">
                            {presentedStation.frequency}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {presentedStation.codec} {presentedStation.bitrate} kbps
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggleFavorite(presentedStation.id)}
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors focus-visible:outline-2 focus-visible:outline-sky-400 ${
                      favorites.has(presentedStation.id)
                        ? 'border-rose-400/40 bg-rose-500/15 text-rose-400'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:text-white'
                    }`}
                    aria-label="Enregistrer cette radio en favori"
                  >
                    <Heart
                      className={`h-4 w-4 ${
                        favorites.has(presentedStation.id) ? 'fill-current' : ''
                      }`}
                    />
                  </button>
                </div>

                <div className="mt-4 border-t border-white/10 pt-4">
                  <p className="text-xs font-medium text-amber-300/95">
                    {presentedStation.editorialFocus}
                  </p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                    {presentedStation.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                  <span>Thématiques :</span>
                  {presentedStation.tags.map((tag, idx) => (
                    <span key={tag} className="text-slate-300">
                      {tag}
                      {idx < presentedStation.tags.length - 1 ? ' ·' : ''}
                    </span>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectStation(presentedStation)}
                    className="flex min-h-[44px] items-center gap-2 rounded-xl bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 whitespace-nowrap shrink-0"
                  >
                    {currentStation?.id === presentedStation.id &&
                    playbackStatus === 'playing' ? (
                      <>
                        <Pause className="h-4 w-4 fill-current" />
                        <span>En cours d&apos;écoute</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current" />
                        <span>Écouter cette radio</span>
                      </>
                    )}
                  </button>

                  {presentedStation.website && (
                    <a
                      href={presentedStation.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/12 px-4 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0"
                    >
                      <span>Site officiel</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex h-full flex-col justify-center py-8 text-center">
                <p className="text-sm text-slate-300">
                  Sélectionnez une station à gauche ou cliquez sur un autre pays du globe.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
