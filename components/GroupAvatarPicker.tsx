'use client';

import { useState } from 'react';
import { Search, X, Film, Tv } from 'lucide-react';

export interface SelectedAvatarMedia {
  tmdb_id: number;
  media_type: 'movie' | 'tv';
  title: string;
  poster_path: string;
}

interface SearchItem {
  id: number;
  media_type?: 'movie' | 'tv';
  title?: string;
  name?: string;
  poster_path?: string | null;
  first_air_date?: string;
}

export function GroupAvatarPicker({
  value,
  onChange,
}: {
  value: SelectedAvatarMedia | null;
  onChange: (media: SelectedAvatarMedia | null) => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchItem[]>([]);
  const [searching, setSearching] = useState(false);

  async function handleSearch() {
    const trimmed = query.trim();
    if (!trimmed) return;

    setSearching(true);
    try {
      const res = await fetch(`/api/media/search?q=${encodeURIComponent(trimmed)}`);
      if (!res.ok) return;
      const data = await res.json();
      const list: SearchItem[] = Array.isArray(data.results) ? data.results : [];
      setResults(list.filter((item) => item.poster_path));
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="space-y-3">
      <label className="block text-xs font-medium text-[#9CA3AF]">
        Avatar do grupo (filme ou série opcional)
      </label>

      {value ? (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#111317] border border-[#2B303B] p-2.5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={`https://image.tmdb.org/t/p/w92${value.poster_path}`}
              alt={value.title}
              className="w-10 h-14 rounded-lg object-cover shrink-0 border border-[#2B303B]"
            />
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#F9FAFB] truncate">{value.title}</p>
              <p className="text-xs text-[#9CA3AF]">
                {value.media_type === 'tv' ? 'Série' : 'Filme'} selecionada
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-rose-400 hover:bg-rose-500/10 transition"
            title="Remover avatar"
          >
            <X size={16} />
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
                placeholder="Buscar filme ou série para usar como ícone..."
                className="w-full rounded-lg bg-[#20242C] border border-[#2B303B] pl-9 pr-3 py-2 text-sm text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#F59E0B] transition"
              />
            </div>
            <button
              type="button"
              onClick={handleSearch}
              disabled={searching || !query.trim()}
              className="rounded-lg bg-[#20242C] hover:bg-[#2B303B] border border-[#2B303B] px-3.5 py-2 text-xs font-medium text-[#F9FAFB] transition disabled:opacity-50"
            >
              {searching ? '...' : 'Buscar'}
            </button>
          </div>

          {results.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-h-48 overflow-y-auto p-1">
              {results.slice(0, 12).map((item) => {
                const mediaType = item.media_type ?? (item.first_air_date ? 'tv' : 'movie');
                const title = item.title || item.name || 'Sem título';
                return (
                  <button
                    key={`${mediaType}-${item.id}`}
                    type="button"
                    onClick={() => {
                      onChange({
                        tmdb_id: item.id,
                        media_type: mediaType,
                        title,
                        poster_path: item.poster_path!,
                      });
                      setResults([]);
                      setQuery('');
                    }}
                    className="group relative rounded-lg overflow-hidden border border-[#2B303B] hover:border-[#F59E0B] transition text-left"
                    title={title}
                  >
                    <img
                      src={`https://image.tmdb.org/t/p/w185${item.poster_path}`}
                      alt={title}
                      className="w-full aspect-[2/3] object-cover group-hover:scale-105 transition"
                    />
                    <span className="absolute top-1 right-1 p-1 rounded bg-black/70 text-[#F9FAFB]">
                      {mediaType === 'tv' ? <Tv size={10} /> : <Film size={10} />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}