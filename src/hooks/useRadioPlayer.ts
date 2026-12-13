import Hls from 'hls.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaybackStatus, RadioStation } from '../types/radio';

interface UseRadioPlayerReturn {
  currentStation: RadioStation | null;
  status: PlaybackStatus;
  errorMessage: string | null;
  volume: number;
  isMuted: boolean;
  playStation: (station: RadioStation) => void;
  togglePlayPause: () => void;
  setVolume: (value: number) => void;
  toggleMute: () => void;
  retryCurrent: () => void;
}

const VOLUME_STORAGE_KEY = 'orbitainfo_volume';

function readStoredVolume(): number {
  try {
    const raw = window.localStorage.getItem(VOLUME_STORAGE_KEY);
    if (!raw) return 0.82;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) return parsed;
  } catch {
    // Mode privé Safari ou stockage désactivé
  }
  return 0.82;
}

export function useRadioPlayer(): UseRadioPlayerReturn {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const activeUrlRef = useRef<string>('');
  const triedFallbackRef = useRef<boolean>(false);
  const currentStationRef = useRef<RadioStation | null>(null);

  const [currentStation, setCurrentStation] = useState<RadioStation | null>(null);
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [volume, setVolumeState] = useState<number>(readStoredVolume);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  const destroyHls = useCallback(() => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
  }, []);

  const loadAndPlayUrl = useCallback(
    (url: string, station: RadioStation) => {
      const audio = audioRef.current;
      if (!audio) return;

      destroyHls();
      activeUrlRef.current = url;
      setStatus('loading');
      setErrorMessage(null);

      const isHls = /\.m3u8(\?|$)/i.test(url) || url.includes('/medi1');
      const canPlayNativeHls =
        audio.canPlayType('application/vnd.apple.mpegurl') !== '' ||
        audio.canPlayType('application/x-mpegURL') !== '';

      if (isHls && !canPlayNativeHls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
          backBufferLength: 30,
        });
        hlsRef.current = hls;

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          audio.play().catch(() => {
            setStatus('paused');
          });
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            if (!triedFallbackRef.current && station.fallbackStreamUrl) {
              triedFallbackRef.current = true;
              loadAndPlayUrl(station.fallbackStreamUrl, station);
            } else {
              destroyHls();
              setStatus('error');
              setErrorMessage('Flux momentanément indisponible sur ce navigateur.');
            }
          }
        });

        hls.loadSource(url);
        hls.attachMedia(audio);
      } else {
        // Ne jamais forcer crossOrigin="anonymous" sur les flux MP3/AAC Icecast/Shoutcast
        audio.src = url;
        audio.load();
        audio.play().catch(() => {
          setStatus('paused');
        });
      }
    },
    [destroyHls]
  );

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'none';
    audio.volume = isMuted ? 0 : volume;
    audioRef.current = audio;

    const handlePlaying = () => {
      setStatus('playing');
      setErrorMessage(null);
    };
    const handleWaiting = () => {
      setStatus((prev) => (prev === 'idle' ? 'idle' : 'loading'));
    };
    const handlePause = () => {
      setStatus((prev) => (prev === 'error' || prev === 'idle' ? prev : 'paused'));
    };
    const handleError = () => {
      const station = currentStationRef.current;
      if (station && !triedFallbackRef.current && station.fallbackStreamUrl) {
        triedFallbackRef.current = true;
        loadAndPlayUrl(station.fallbackStreamUrl, station);
        return;
      }
      setStatus('error');
      setErrorMessage('Impossible de joindre ce flux radio en direct.');
    };

    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('error', handleError);

    return () => {
      destroyHls();
      audio.pause();
      audio.src = '';
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('error', handleError);
      audioRef.current = null;
    };
  }, [destroyHls, loadAndPlayUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const playStation = useCallback(
    (station: RadioStation) => {
      currentStationRef.current = station;
      setCurrentStation(station);
      triedFallbackRef.current = false;
      loadAndPlayUrl(station.streamUrl, station);
    },
    [loadAndPlayUrl]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    const station = currentStationRef.current;
    if (!audio || !station) return;

    if (status === 'playing' || status === 'loading') {
      audio.pause();
      setStatus('paused');
    } else if (status === 'error') {
      triedFallbackRef.current = false;
      loadAndPlayUrl(station.streamUrl, station);
    } else {
      if (!audio.src && !hlsRef.current) {
        loadAndPlayUrl(station.streamUrl, station);
      } else {
        audio.play().catch(() => {
          loadAndPlayUrl(station.streamUrl, station);
        });
      }
    }
  }, [loadAndPlayUrl, status]);

  const retryCurrent = useCallback(() => {
    const station = currentStationRef.current;
    if (!station) return;
    triedFallbackRef.current = false;
    loadAndPlayUrl(station.streamUrl, station);
  }, [loadAndPlayUrl]);

  const setVolume = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
    try {
      window.localStorage.setItem(VOLUME_STORAGE_KEY, String(clamped));
    } catch {
      // Ignorer
    }
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  return {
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
  };
}
