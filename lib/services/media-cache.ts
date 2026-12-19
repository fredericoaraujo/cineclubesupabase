import 'server-only';
import { createAdminClient } from '@/lib/supabase/admin';
import { getTmdbDetails } from '@/lib/services/tmdb';
import { fetchRottenTomatoesScore, isScoreCacheValid } from '@/lib/services/omdb';

export async function getOrUpdateMediaItem(type: 'movie' | 'tv', tmdbId: number) {
  const supabase = createAdminClient();

  const { data: cached } = await supabase
    .from('media_items')
    .select('*')
    .eq('tmdb_id', tmdbId)
    .eq('media_type', type)
    .maybeSingle();

  const needsScoreRefresh = !isScoreCacheValid(cached?.scores_updated_at);

  // Sempre busca detalhes completos do TMDB (com cache HTTP de 1h) se não houver registro local
  const details = await getTmdbDetails(type, tmdbId);
  const externalIds = details.external_ids as { imdb_id?: string } | undefined;
  const imdbId = externalIds?.imdb_id ?? cached?.imdb_id ?? null;

  const providersRoot = details['watch/providers'] as {
    results?: { BR?: { flatrate?: Array<{ provider_id: number; provider_name: string; logo_path: string }> } };
  } | undefined;
  const watchProviders = providersRoot?.results?.BR?.flatrate ?? [];

  let rottenTomatoesScore: number | null = cached?.rotten_tomatoes_score ?? null;
  let scoresUpdatedAt: string | null = cached?.scores_updated_at ?? null;

  if (imdbId && needsScoreRefresh) {
    rottenTomatoesScore = await fetchRottenTomatoesScore(imdbId);
    scoresUpdatedAt = new Date().toISOString();
  }

  const titlePt = (details.title || details.name || 'Sem título') as string;
  const record = {
    tmdb_id: tmdbId,
    media_type: type,
    title_pt: titlePt,
    poster_path: (details.poster_path as string) ?? null,
    backdrop_path: (details.backdrop_path as string) ?? null,
    imdb_id: imdbId,
    rotten_tomatoes_score: rottenTomatoesScore,
    watch_providers: watchProviders,
    metadata: {
      overview: details.overview ?? null,
      number_of_seasons: details.number_of_seasons ?? null,
      number_of_episodes: details.number_of_episodes ?? null,
      release_date: details.release_date ?? details.first_air_date ?? null,
    },
    scores_updated_at: scoresUpdatedAt,
    updated_at: new Date().toISOString(),
  };

  await supabase.from('media_items').upsert(record, { onConflict: 'tmdb_id,media_type' });

  return { item: record, details };
}
