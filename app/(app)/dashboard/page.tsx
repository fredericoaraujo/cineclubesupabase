import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getRecentReleasesBR, getTmdbDetails, getTrendingByProvider } from '@/lib/services/tmdb';
import { MediaCard } from '@/components/MediaCard';

const PROVIDERS = [
  { id: 8, name: 'Netflix' },
  { id: 119, name: 'Prime Video' },
  { id: 1899, name: 'Max' },
  { id: 337, name: 'Disney+' },
  { id: 350, name: 'Apple TV+' },
];

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string; type?: string }>;
}) {
  const params = await searchParams;
  const providerId = Number(params.provider) || 8;
  const mediaType = params.type === 'tv' ? 'tv' : 'movie';

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const [trending, releases, lovedRows] = await Promise.all([
    getTrendingByProvider(mediaType, providerId, 1),
    getRecentReleasesBR(mediaType, 1),
    user
      ? supabase
          .from('media_reactions')
          .select('tmdb_id, media_type')
          .eq('user_id', user.id)
          .eq('reaction', 'LOVED')
          .order('created_at', { ascending: false })
          .limit(2)
      : Promise.resolve({ data: [] }),
  ]);

  // Busca recomendações baseadas no último título marcado como "LOVED"
  let recommendations: Array<Record<string, unknown>> = [];
  const lastLoved = lovedRows.data?.[0];
  if (lastLoved) {
    const details = await getTmdbDetails(lastLoved.media_type as 'movie' | 'tv', lastLoved.tmdb_id);
    const recRoot = details.recommendations as { results?: Array<Record<string, unknown>> } | undefined;
    recommendations = recRoot?.results?.slice(0, 6) ?? [];
  }

  // Busca notas em cache no Supabase para os títulos exibidos
  const trendingIds = trending.results.slice(0, 6).map((item) => Number(item.id));
  const { data: cachedScores } = await supabase
    .from('media_items')
    .select('tmdb_id, rotten_tomatoes_score')
    .eq('media_type', mediaType)
    .in('tmdb_id', trendingIds);

  const scoreMap = new Map(cachedScores?.map((r) => [r.tmdb_id, r.rotten_tomatoes_score]) ?? []);
  const hero = trending.results[0];

  return (
    <div className="space-y-8">
      {/* Filtros superiores */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard?type=movie&provider=${providerId}`}
            className={`px-3 py-1.5 rounded-lg text-sm ${mediaType === 'movie' ? 'bg-[#F59E0B] text-[#111317] font-semibold' : 'bg-[#20242C] text-[#9CA3AF]'}`}
          >
            Filmes
          </Link>
          <Link
            href={`/dashboard?type=tv&provider=${providerId}`}
            className={`px-3 py-1.5 rounded-lg text-sm ${mediaType === 'tv' ? 'bg-[#F59E0B] text-[#111317] font-semibold' : 'bg-[#20242C] text-[#9CA3AF]'}`}
          >
            Séries
          </Link>
        </div>

        <div className="flex flex-wrap gap-2">
          {PROVIDERS.map((p) => (
            <Link
              key={p.id}
              href={`/dashboard?type=${mediaType}&provider=${p.id}`}
              className={`px-3 py-1 rounded-full text-xs border transition ${
                providerId === p.id
                  ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#F59E0B]'
                  : 'border-[#2B303B] bg-[#1A1D24] text-[#9CA3AF] hover:text-[#F9FAFB]'
              }`}
            >
              {p.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Hero Banner */}
      {hero && (
        <section className="relative rounded-2xl overflow-hidden bg-[#1A1D24] border border-[#2B303B] min-h-[260px] flex items-end p-6">
          {typeof hero.backdrop_path === 'string' && (
            <img
              src={`https://image.tmdb.org/t/p/w1280${hero.backdrop_path}`}
              alt={String(hero.title || hero.name)}
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
          )}
          <div className="relative z-10 max-w-xl space-y-3">
            <span className="text-xs uppercase tracking-wider text-[#F59E0B] font-semibold">
              Em Alta na plataforma selecionada
            </span>
            <h1 className="text-3xl font-bold">{String(hero.title || hero.name)}</h1>
            <div className="flex gap-3">
              <Link
                href={`/titulo/${mediaType}/${hero.id}`}
                className="px-5 py-2 rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] text-sm font-semibold transition"
              >
                Ver detalhes
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Em Alta na Plataforma */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Em Alta</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
          {trending.results.slice(0, 6).map((item) => (
            <MediaCard
              key={String(item.id)}
              tmdbId={Number(item.id)}
              mediaType={mediaType}
              title={String(item.title || item.name)}
              posterPath={item.poster_path as string | null}
              rottenTomatoesScore={scoreMap.get(Number(item.id)) ?? null}
            />
          ))}
        </div>
      </section>

      {/* Lançamentos */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Lançamentos nas plataformas</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
          {releases.results.slice(0, 6).map((item) => (
            <MediaCard
              key={String(item.id)}
              tmdbId={Number(item.id)}
              mediaType={mediaType}
              title={String(item.title || item.name)}
              posterPath={item.poster_path as string | null}
            />
          ))}
        </div>
      </section>

      {/* Indicações de gosto parecido */}
      {recommendations.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Parecidos com o que você amou</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-4">
            {recommendations.map((item) => (
              <MediaCard
                key={String(item.id)}
                tmdbId={Number(item.id)}
                mediaType={(item.media_type as 'movie' | 'tv') || mediaType}
                title={String(item.title || item.name)}
                posterPath={item.poster_path as string | null}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}