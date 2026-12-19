'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Search, Film, Tv, Compass } from 'lucide-react';

interface SearchResult {
  id: number;
  media_type?: 'movie' | 'tv';
  title?: string;
  name?: string;
  poster_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
}

export default function DiscoverPage() {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'movie' | 'tv'>('all');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setSearched(true);

    try {
      const res = await fetch(`/api/media/search?q=${encodeURIComponent(trimmed)}`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Erro ao buscar títulos.');
      }
      const data = await res.json();
      const list: SearchResult[] = Array.isArray(data.results) ? data.results : Array.isArray(data) ? data : [];
      setResults(list.filter((item) => item.media_type === 'movie' || item.media_type === 'tv' || (!item.media_type && (item.title || item.name))));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao buscar títulos.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  const filtered = results.filter((item) => {
    const inferredType = item.media_type ?? (item.first_air_date ? 'tv' : 'movie');
    if (filterType === 'all') return true;
    return inferredType === filterType;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B]">
          <Compass size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#F9FAFB]">Descobrir</h1>
          <p className="text-sm text-[#9CA3AF]">
            Pesquise filmes e séries no catálogo TMDB
          </p>
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ex.: Matrix, Breaking Bad, Interestelar..."
            className="w-full rounded-xl bg-[#1A1D24] border border-[#2B303B] pl-10 pr-4 py-2.5 text-sm text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#F59E0B] transition"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="rounded-xl bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-6 py-2.5 text-sm transition disabled:opacity-50"
        >
          {loading ? 'Buscando...' : 'Buscar'}
        </button>
      </form>

      <div className="flex items-center gap-2">
        {(['all', 'movie', 'tv'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilterType(t)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition ${
              filterType === t
                ? 'bg-[#F59E0B]/15 text-[#F59E0B] border-[#F59E0B]/40'
                : 'bg-[#1A1D24] text-[#9CA3AF] border-[#2B303B] hover:text-[#F9FAFB]'
            }`}
          >
            {t === 'all' ? 'Todos' : t === 'movie' ? 'Filmes' : 'Séries'}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-3">
          {error}
        </p>
      )}

      {!searched ? (
        <div className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-10 text-center space-y-2">
          <p className="text-[#F9FAFB] font-medium">Comece buscando um título</p>
          <p className="text-sm text-[#9CA3AF]">
            Digite o nome de um filme ou série acima para ver detalhes, avaliar e acompanhar episódios.
          </p>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-xl bg-[#1A1D24] border border-[#2B303B] aspect-[2/3] animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-8 text-center">
          <p className="text-sm text-[#9CA3AF]">Nenhum resultado encontrado para “{query}”.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map((item) => {
            const mediaType = item.media_type ?? (item.first_air_date ? 'tv' : 'movie');
            const title = item.title || item.name || 'Sem título';
            const date = item.release_date || item.first_air_date || '';
            const year = date ? date.slice(0, 4) : null;

            return (
              <Link
                key={`${mediaType}-${item.id}`}
                href={`/titulo/${mediaType}/${item.id}`}
                className="group rounded-xl overflow-hidden bg-[#1A1D24] border border-[#2B303B] hover:border-[#F59E0B] transition flex flex-col"
              >
                <div className="aspect-[2/3] bg-[#20242C] overflow-hidden">
                  {item.poster_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w342${item.poster_path}`}
                      alt={title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-[#9CA3AF] px-3 text-center">
                      Sem pôster
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <p className="text-sm font-medium text-[#F9FAFB] line-clamp-1">{title}</p>
                  <div className="flex items-center gap-1.5 text-xs text-[#9CA3AF]">
                    {mediaType === 'tv' ? <Tv size={12} /> : <Film size={12} />}
                    <span>{mediaType === 'tv' ? 'Série' : 'Filme'}</span>
                    {year && <span>• {year}</span>}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}