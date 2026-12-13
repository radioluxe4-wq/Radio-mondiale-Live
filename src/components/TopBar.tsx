import { Search } from 'lucide-react';

interface TopBarProps {
  isHudHidden: boolean;
  onQuickJumpCountry: (iso2: string) => void;
  onOpenSearch: () => void;
  onOpenFavorites: () => void;
}

export function TopBar({
  isHudHidden,
  onQuickJumpCountry,
  onOpenSearch,
  onOpenFavorites,
}: TopBarProps) {
  if (isHudHidden) return null;

  return (
    <header className="pointer-events-auto fixed top-0 right-0 left-0 z-30 border-b border-white/10 bg-[#060a14]/90 px-4 py-3 sm:px-8">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8">
        {/* Zone 1 : Marque sur une ligne */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onQuickJumpCountry('MA');
          }}
          className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400"
        >
          Orbita Info
        </a>

        {/* Zone 2 : Liens d'accès direct sur une ligne */}
        <nav
          aria-label="Accès rapide aux pays"
          className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex"
        >
          <button
            type="button"
            onClick={() => onQuickJumpCountry('MA')}
            className="underline-offset-4 transition-colors hover:text-white hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            Maroc
          </button>
          <button
            type="button"
            onClick={() => onQuickJumpCountry('ES')}
            className="underline-offset-4 transition-colors hover:text-white hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            Espagne
          </button>
          <button
            type="button"
            onClick={() => onQuickJumpCountry('FR')}
            className="underline-offset-4 transition-colors hover:text-white hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            France
          </button>
          <button
            type="button"
            onClick={() => onQuickJumpCountry('GB')}
            className="underline-offset-4 transition-colors hover:text-white hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            Royaume-Uni
          </button>
          <button
            type="button"
            onClick={onOpenFavorites}
            className="underline-offset-4 transition-colors hover:text-white hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            Favoris
          </button>
        </nav>

        {/* Zone 3 : Action principale */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex min-h-[40px] items-center gap-2 rounded-xl bg-sky-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-sky-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Explorer un pays</span>
          </button>
        </div>
      </div>
    </header>
  );
}
