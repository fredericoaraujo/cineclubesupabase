import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { getTmdbDetails } from '@/lib/services/tmdb';
import { ReactionForm } from '@/components/ReactionForm';
import { EpisodeChecklist } from '@/components/EpisodeChecklist';

interface Season {
  season_number: number;
  episode_count: number;
  name?: string;
}

export default async function TitleDetailPage({
  params,
}: {
  params: Promise<{ type: string; id: string }>;
}) {
  const { type, id } = await params;
  const tmdbId = Number(id);

  if ((type !== 'movie' && type !== 'tv') || !Number.isInteger(tmdbId) || tmdbId <= 0) {
    notFound();
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [details, membershipsRes, progressRes] = await Promise.all([
    getTmdbDetails(type, tmdbId).catch(() => null),
    user
      ? supabase
          .from('group_members')
          .select('group_id, groups(id, name)')
          .eq('user_id', user.id)
          .eq('status', 'ACTIVE')
      : Promise.resolve({ data: [] }),
    user && type === 'tv'
      ? supabase
          .from('episode_progress')
          .select('season_number, episode_number')
          .eq('user_id', user.id)
          .eq('tmdb_id', tmdbId)
      : Promise.resolve({ data: [] }),
  ]);

  if (!details) notFound();

  const title = String(details.title || details.name || 'Sem título');
  const overview = String(details.overview || 'Sinopse não disponível em português.');
  const posterPath = typeof details.poster_path === 'string' ? details.poster_path : null;
  const backdropPath = typeof details.backdrop_path === 'string' ? details.backdrop_path : null;
  const releaseDate = String(details.release_date || details.first_air_date || '');
  const year = releaseDate ? releaseDate.slice(0, 4) : '';
  const voteAverage = typeof details.vote_average === 'number' ? details.vote_average.toFixed(1) : null;

  const userGroups = (membershipsRes.data ?? [])
    .map((m) => {
      const g = m.groups as unknown as { id: string; name: string } | null;
      return g ? { id: g.id, name: g.name } : null;
    })
    .filter((g): g is { id: string; name: string } => g !== null);

  const seasons = Array.isArray(details.seasons)
    ? (details.seasons as Season[]).filter((s) => s.season_number > 0 && s.episode_count > 0)
    : [];

  const watchedBySeason = new Map<number, number[]>();
  for (const row of progressRes.data ?? []) {
    const list = watchedBySeason.get(row.season_number) ?? [];
    list.push(row.episode_number);
    watchedBySeason.set(row.season_number, list);
  }

  return (
    <div className="space-y-8">
      <Link
        href={`/dashboard?type=${type}`}
        className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-[#F59E0B] transition"
      >
        <ArrowLeft size={16} /> Voltar ao dashboard
      </Link>

      {/* Hero / Cabeçalho */}
      <section className="relative rounded-2xl overflow-hidden bg-[#1A1D24] border border-[#2B303B]">
        {backdropPath && (
          <img
            src={`https://image.tmdb.org/t/p/w1280${backdropPath}`}
            alt={title}
            className="absolute inset-0 w-full h-full object-cover opacity-25"
          />
        )}
        <div className="relative z-10 p-6 flex flex-col sm:flex-row gap-6">
          {posterPath ? (
            <img
              src={`https://image.tmdb.org/t/p/w342${posterPath}`}
              alt={title}
              className="w-40 sm:w-48 rounded-xl object-cover border border-[#2B303B] shrink-0"
            />
          ) : (
            <div className="w-40 sm:w-48 aspect-[2/3] rounded-xl bg-[#20242C] border border-[#2B303B] flex items-center justify-center text-xs text-[#9CA3AF] shrink-0">
              Sem pôster
            </div>
          )}

          <div className="space-y-3 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
              <span className="px-2 py-0.5 rounded bg-[#F59E0B]/15 text-[#F59E0B] font-semibold uppercase">
                {type === 'tv' ? 'Série' : 'Filme'}
              </span>
              {year && <span>{year}</span>}
              {voteAverage && <span>TMDB {voteAverage}/10</span>}
            </div>
            <h1 className="text-3xl font-bold text-[#F9FAFB]">{title}</h1>
            <p className="text-sm text-[#D1D5DB] leading-relaxed max-w-3xl">{overview}</p>
          </div>
        </div>
      </section>

      {/* Avaliação / Reação */}
      <ReactionForm tmdbId={tmdbId} mediaType={type} userGroups={userGroups} />

      {/* Progresso de Temporadas e Episódios (apenas séries) */}
      {type === 'tv' && seasons.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Temporadas e episódios</h2>
          <div className="space-y-3">
            {seasons.map((season) => (
              <EpisodeChecklist
                key={season.season_number}
                tmdbId={tmdbId}
                seasonNumber={season.season_number}
                episodeCount={season.episode_count}
                initialWatched={watchedBySeason.get(season.season_number) ?? []}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}