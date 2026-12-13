import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getCountryFlag } from '../data/countries';
import type { PlaybackStatus, RadioStation } from '../types/radio';
import { AudioVisualizer } from './AudioVisualizer';

interface AudioPlayerDockProps {
  currentStation: RadioStation | null;
  selectedCountryName: string | null;
  selectedCountryIso2: string | null;
  status: PlaybackStatus;
  errorMessage: string | null;
  volume: number;
  isMuted: boolean;
  isFavorite: boolean;
  isDrawerOpen: boolean;
  isHudHidden: boolean;
  canSwitchStation: boolean;
  onTogglePlayPause: () => void;
  onPrevStation: () => void;
  onNextStation: () => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: () => void;
  onToggleDrawer: () => void;
  onToggleHudHidden: () => void;
  onRetry: () => void;
}

export function AudioPlayerDock({
  currentStation,
  selectedCountryName,
  selectedCountryIso2,
  status,
  errorMessage,
  volume,
  isMuted,
  isFavorite,
  isDrawerOpen,
  isHudHidden,
  canSwitchStation,
  onTogglePlayPause,
  onPrevStation,
  onNextStation,
  onVolumeChange,
  onToggleMute,
  onToggleFavorite,
  onToggleDrawer,
  onToggleHudHidden,
  onRetry,
}: AudioPlayerDockProps) {
  if (isHudHidden) {
    return (
      <div className="fixed bottom-4 left-1/2 z-30 -translate-x-1/2">
        <button
          type="button"
          onClick={onToggleHudHidden}
          className="flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-[#0a101d]/95 px-4 py-2 text-xs font-medium text-slate-100 shadow-xl transition-colors hover:border-sky-400/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 whitespace-nowrap shrink-0"
        >
          <Eye className="h-4 w-4 text-sky-400" />
          <span>Afficher le lecteur</span>
        </button>
      </div>
    );
  }

  const statusLabel =
    status === 'playing'
      ? 'En direct'
      : status === 'loading'
        ? 'Connexion au flux...'
        : status === 'error'
          ? errorMessage || 'Flux indisponible'
          : status === 'paused'
            ? 'En pause'
            : 'Prêt';

  const flagIso = currentStation?.countryCode ?? selectedCountryIso2 ?? '';

  return (
    <div className="pointer-events-auto fixed bottom-3 left-1/2 z-30 w-[min(960px,95vw)] -translate-x-1/2 sm:bottom-5">
      <div className="rounded-2xl border border-white/12 bg-[#0a101d]/95 px-3 py-2.5 shadow-2xl sm:px-5 sm:py-3">
        <div className="flex items-center justify-between gap-3 sm:gap-5">
          {/* Zone Gauche : Identité station & visualiseur */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={onToggleDrawer}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#121a2d] text-lg transition-colors hover:border-sky-400/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
              aria-label="Ouvrir la présentation de la station"
              title="Voir la présentation et les stations"
            >
              {flagIso ? (
                <span aria-hidden="true">{getCountryFlag(flagIso)}</span>
              ) : (
                <Radio className="h-5 w-5 text-sky-400" />
              )}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2.5">
                <p className="truncate font-display text-sm font-semibold text-white sm:text-[15px]">
                  {currentStation
                    ? currentStation.name
                    : selectedCountryName
                      ? `Radios d'actualité · ${selectedCountryName}`
                      : 'Sélectionnez un pays sur le globe'}
                </p>
                <span
                  className={`hidden shrink-0 text-[11px] font-medium sm:inline ${
                    status === 'playing'
                      ? 'text-emerald-400'
                      : status === 'error'
                        ? 'text-rose-400'
                        : status === 'loading'
                          ? 'text-amber-300'
                          : 'text-slate-400'
                  }`}
                >
                  {statusLabel}
                </span>
              </div>

              {currentStation ? (
                <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
                  <span className="truncate text-slate-300">{currentStation.countryNameFr}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{currentStation.language}</span>
                  {currentStation.frequency && (
                    <>
                      <span className="hidden sm:inline" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono-tabular hidden sm:inline">
                        {currentStation.frequency}
                      </span>
                    </>
                  )}
                  <span className="hidden md:inline" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-tabular hidden md:inline">
                    {currentStation.bitrate} kbps
                  </span>
                </div>
              ) : (
                <p className="mt-0.5 truncate text-xs text-slate-400">
                  Faites tourner la Terre et cliquez sur un pays pour écouter l&apos;info en direct.
                </p>
              )}
            </div>

            <div className="hidden lg:block">
              <AudioVisualizer status={status} volume={volume} isMuted={isMuted} />
            </div>
          </div>

          {/* Zone Centre : Contrôles audio */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={onPrevStation}
              disabled={!canSwitchStation}
              className="hidden h-10 w-10 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/8 hover:text-white disabled:opacity-30 sm:flex focus-visible:outline-2 focus-visible:outline-sky-400"
              aria-label="Station précédente"
            >
              <SkipBack className="h-4 w-4" />
            </button>

            {status === 'error' ? (
              <button
                type="button"
                onClick={onRetry}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-md transition-transform active:scale-95 hover:bg-amber-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
                aria-label="Réessayer le flux"
                title="Réessayer le flux"
              >
                <RotateCcw className="h-5 w-5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onTogglePlayPause}
                disabled={!currentStation}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-400 text-slate-950 shadow-md transition-transform active:scale-95 hover:bg-sky-300 disabled:bg-slate-700 disabled:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
                aria-label={status === 'playing' ? 'Mettre en pause' : 'Lire en direct'}
              >
                {status === 'loading' ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : status === 'playing' ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-5 w-5 fill-current" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onNextStation}
              disabled={!canSwitchStation}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 transition-colors hover:bg-white/8 hover:text-white disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-sky-400"
              aria-label="Station suivante"
            >
              <SkipForward className="h-4 w-4" />
            </button>
          </div>

          {/* Zone Droite : Volume, Favoris, Présentation, Masquer */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <div className="hidden items-center gap-2 pr-1 md:flex">
              <button
                type="button"
                onClick={onToggleMute}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/8 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-400"
                aria-label={isMuted ? 'Réactiver le son' : 'Couper le son'}
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={isMuted ? 0 : volume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                className="audio-slider w-20"
                aria-label="Volume"
              />
            </div>

            {currentStation && (
              <button
                type="button"
                onClick={onToggleFavorite}
                className={`hidden h-10 w-10 items-center justify-center rounded-xl transition-colors sm:flex focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  isFavorite
                    ? 'bg-rose-500/15 text-rose-400'
                    : 'text-slate-400 hover:bg-white/8 hover:text-white'
                }`}
                aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              >
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDrawer}
              className={`flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                isDrawerOpen
                  ? 'border-sky-400/50 bg-sky-400/15 text-sky-200'
                  : 'border-white/12 bg-white/5 text-slate-200 hover:bg-white/10'
              }`}
              aria-expanded={isDrawerOpen}
            >
              <span className="hidden sm:inline">Présentation</span>
              <span className="sm:hidden">Radios</span>
              {isDrawerOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onToggleHudHidden}
              className="hidden h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-white/8 hover:text-white sm:flex focus-visible:outline-2 focus-visible:outline-sky-400"
              aria-label="Masquer le lecteur pour admirer le globe"
              title="Mode plein globe"
            >
              <EyeOff className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
