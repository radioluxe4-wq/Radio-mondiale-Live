import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioPlayerDock } from './components/AudioPlayerDock';
import { CountrySearchModal } from './components/CountrySearchModal';
import { EarthGlobe, type SelectedGeoCountry } from './components/EarthGlobe';
import { StationDrawer } from './components/StationDrawer';
import { TopBar } from './components/TopBar';
import { getFeaturedCountry } from './data/countries';
import { CURATED_NEWS_RADIOS } from './data/newsRadios';
import { useRadioPlayer } from './hooks/useRadioPlayer';
import { fetchNewsRadiosByCountry } from './services/radioService';
import type { RadioStation } from './types/radio';

const FAVORITES_STORAGE_KEY = 'orbitainfo_favorites';

function readStoredFavorites(): RadioStation[] {
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RadioStation[]) : [];
  } catch {
    return [];
  }
}

const DEFAULT_MOROCCO: SelectedGeoCountry = {
  iso2: 'MA',
  nameFr: 'Maroc',
  lat: 31.79,
  lon: -7.09,
};

export default function App() {
  const [selectedCountry, setSelectedCountry] = useState<SelectedGeoCountry>(DEFAULT_MOROCCO);
  const [stations, setStations] = useState<RadioStation[]>(() => CURATED_NEWS_RADIOS.MA ?? []);
  const [isLoadingStations, setIsLoadingStations] = useState(false);
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isHudHidden, setIsHudHidden] = useState(false);
  const [searchModalTab, setSearchModalTab] = useState<'countries' | 'favorites' | null>(null);
  const [favoriteStations, setFavoriteStations] = useState<RadioStation[]>(readStoredFavorites);

  const abortRef = useRef<AbortController | null>(null);
  const hasInteractedRef = useRef(false);

  const {
    currentStation,
    status,
    errorMessage,
    volume,
    isMuted,
    playStation,
    togglePlayPause,
    setVolume,
    toggleMute,
    retryCurrent,
  } = useRadioPlayer();

  // Précharger les stations du Maroc au premier rendu (sans lecture auto forcée pour respecter les politiques navigateur)
  useEffect(() => {
    const controller = new AbortController();
    fetchNewsRadiosByCountry('MA', controller.signal)
      .then((list) => {
        if (list.length > 0) setStations(list);
      })
      .catch(() => {
        // Fallback silencieux sur la liste curatée déjà affichée
      });
    return () => controller.abort();
  }, []);

  const favoriteIds = useMemo(
    () => new Set(favoriteStations.map((s) => s.id)),
    [favoriteStations]
  );

  const toggleFavoriteStation = useCallback((station: RadioStation) => {
    setFavoriteStations((prev) => {
      const exists = prev.some((item) => item.id === station.id);
      const next = exists
        ? prev.filter((item) => item.id !== station.id)
        : [station, ...prev];
      try {
        window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignorer en mode navigation privée stricte
      }
      return next;
    });
  }, []);

  const handleSelectCountry = useCallback(
    async (country: SelectedGeoCountry, autoPlayFirst = true) => {
      hasInteractedRef.current = true;
      setSelectedCountry(country);
      setLanguageFilter('all');
      setIsDrawerOpen(true);

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      // Afficher immédiatement les radios curatées si disponibles pendant l'enrichissement API
      const immediateCurated = CURATED_NEWS_RADIOS[country.iso2] ?? [];
      setStations(immediateCurated);
      setIsLoadingStations(true);

      if (autoPlayFirst && immediateCurated.length > 0) {
        // Pour le Maroc par défaut, privilégier le français si disponible en premier
        const frFirst = immediateCurated.find((s) => s.languageGroup === 'fr');
        playStation(frFirst ?? immediateCurated[0]);
      }

      try {
        const loaded = await fetchNewsRadiosByCountry(country.iso2, controller.signal);
        if (controller.signal.aborted) return;
        setStations(loaded);
        if (autoPlayFirst && immediateCurated.length === 0 && loaded.length > 0) {
          playStation(loaded[0]);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
      } finally {
        if (!controller.signal.aborted) {
          setIsLoadingStations(false);
        }
      }
    },
    [playStation]
  );

  const handleQuickJumpCountry = useCallback(
    (iso2: string) => {
      const feat = getFeaturedCountry(iso2);
      if (feat) {
        void handleSelectCountry(
          {
            iso2: feat.iso2,
            nameFr: feat.nameFr,
            lat: feat.lat,
            lon: feat.lon,
          },
          true
        );
      }
    },
    [handleSelectCountry]
  );

  const filteredStations = useMemo(() => {
    if (languageFilter === 'all') return stations;
    return stations.filter((s) => s.languageGroup === languageFilter);
  }, [stations, languageFilter]);

  const activeList = filteredStations.length > 0 ? filteredStations : stations;

  const handlePrevStation = useCallback(() => {
    if (activeList.length === 0) return;
    if (!currentStation) {
      playStation(activeList[0]);
      return;
    }
    const idx = activeList.findIndex((s) => s.id === currentStation.id);
    const prevIdx = idx <= 0 ? activeList.length - 1 : idx - 1;
    playStation(activeList[prevIdx]);
  }, [activeList, currentStation, playStation]);

  const handleNextStation = useCallback(() => {
    if (activeList.length === 0) return;
    if (!currentStation) {
      playStation(activeList[0]);
      return;
    }
    const idx = activeList.findIndex((s) => s.id === currentStation.id);
    const nextIdx = idx === -1 || idx === activeList.length - 1 ? 0 : idx + 1;
    playStation(activeList[nextIdx]);
  }, [activeList, currentStation, playStation]);

  const handlePlayStationFromDrawer = useCallback(
    (station: RadioStation) => {
      if (currentStation?.id === station.id) {
        togglePlayPause();
      } else {
        playStation(station);
      }
    },
    [currentStation, playStation, togglePlayPause]
  );

  const handleSelectFavoriteStation = useCallback(
    (station: RadioStation) => {
      const feat = getFeaturedCountry(station.countryCode);
      setSelectedCountry({
        iso2: station.countryCode,
        nameFr: station.countryNameFr,
        lat: feat?.lat ?? 31.79,
        lon: feat?.lon ?? -7.09,
      });
      setIsDrawerOpen(true);
      playStation(station);
      fetchNewsRadiosByCountry(station.countryCode)
        .then((list) => {
          if (list.length > 0) setStations(list);
        })
        .catch(() => {});
    },
    [playStation]
  );

  // Raccourcis clavier pratiques (H = Mode plein globe, Espace = Lecture/Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'h' || e.key === 'H') {
        setIsHudHidden((prev) => !prev);
      } else if (e.code === 'Space' && currentStation) {
        e.preventDefault();
        togglePlayPause();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentStation, togglePlayPause]);

  // Station affichée dans le lecteur (station active ou première station du pays sélectionné)
  const displayStation = currentStation ?? activeList[0] ?? null;

  const handleMainPlayPause = useCallback(() => {
    if (currentStation) {
      togglePlayPause();
    } else if (activeList.length > 0) {
      playStation(activeList[0]);
    }
  }, [activeList, currentStation, playStation, togglePlayPause]);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#060a14]">
      <TopBar
        isHudHidden={isHudHidden}
        onQuickJumpCountry={handleQuickJumpCountry}
        onOpenSearch={() => setSearchModalTab('countries')}
        onOpenFavorites={() => setSearchModalTab('favorites')}
      />

      {/* Scène WebGL plein écran */}
      <div className="h-full w-full">
        <EarthGlobe
          selectedCountry={selectedCountry}
          autoRotate={!isDrawerOpen}
          isPlaying={status === 'playing'}
          onSelectCountry={(country) => void handleSelectCountry(country, true)}
        />
      </div>

      {/* Tiroir de présentation éditoriale & liste des radios d'actualité du pays */}
      {!isHudHidden && (
        <StationDrawer
          isOpen={isDrawerOpen}
          countryNameFr={selectedCountry.nameFr}
          countryIso2={selectedCountry.iso2}
          countryLon={selectedCountry.lon}
          stations={stations}
          isLoadingStations={isLoadingStations}
          currentStation={displayStation}
          playbackStatus={currentStation ? status : 'idle'}
          favorites={favoriteIds}
          languageFilter={languageFilter}
          onLanguageFilterChange={setLanguageFilter}
          onSelectStation={handlePlayStationFromDrawer}
          onToggleFavorite={(id) => {
            const target =
              stations.find((s) => s.id === id) ??
              (currentStation?.id === id ? currentStation : null);
            if (target) toggleFavoriteStation(target);
          }}
          onClose={() => setIsDrawerOpen(false)}
        />
      )}

      {/* Lecteur audio moderne ancré en bas */}
      <AudioPlayerDock
        currentStation={displayStation}
        selectedCountryName={selectedCountry.nameFr}
        selectedCountryIso2={selectedCountry.iso2}
        status={currentStation ? status : 'idle'}
        errorMessage={errorMessage}
        volume={volume}
        isMuted={isMuted}
        isFavorite={displayStation ? favoriteIds.has(displayStation.id) : false}
        isDrawerOpen={isDrawerOpen}
        isHudHidden={isHudHidden}
        canSwitchStation={activeList.length > 1}
        onTogglePlayPause={handleMainPlayPause}
        onPrevStation={handlePrevStation}
        onNextStation={handleNextStation}
        onVolumeChange={setVolume}
        onToggleMute={toggleMute}
        onToggleFavorite={() => {
          if (displayStation) toggleFavoriteStation(displayStation);
        }}
        onToggleDrawer={() => setIsDrawerOpen((prev) => !prev)}
        onToggleHudHidden={() => setIsHudHidden((prev) => !prev)}
        onRetry={retryCurrent}
      />

      {/* Modale de recherche par pays & favoris */}
      <CountrySearchModal
        isOpen={searchModalTab !== null}
        initialTab={searchModalTab ?? 'countries'}
        favoriteStations={favoriteStations}
        onSelectCountry={(country) => void handleSelectCountry(country, true)}
        onSelectFavoriteStation={handleSelectFavoriteStation}
        onClose={() => setSearchModalTab(null)}
      />
    </main>
  );
}
