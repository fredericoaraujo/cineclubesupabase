import 'server-only';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

async function tmdbFetch<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(`${TMDB_BASE_URL}${path}`);
  url.searchParams.set('api_key', process.env.TMDB_API_KEY!);
  url.searchParams.set('language', 'pt-BR');

  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, String(value));
  }

  const res = await fetch(url.toString(), {
    next: { revalidate: 3600 }, // cache HTTP de 1h no Next.js
  });

  if (!res.ok) {
    throw new Error(`Erro ao consultar TMDB (${res.status})`);
  }

  return res.json() as Promise<T>;
}

export async function searchTmdb(query: string, type: 'multi' | 'movie' | 'tv' = 'multi', page = 1) {
  return tmdbFetch<{ results: Record<string, unknown>[]; total_pages: number }>(
    `/search/${type}`,
    { query, page, include_adult: 'false' }
  );
}

export async function getTmdbDetails(type: 'movie' | 'tv', tmdbId: number) {
  return tmdbFetch<Record<string, unknown>>(`/${type}/${tmdbId}`, {
    append_to_response: 'external_ids,watch/providers,recommendations',
  });
}

export async function getTrendingByProvider(
  type: 'movie' | 'tv',
  providerId: number,
  page = 1
) {
  return tmdbFetch<{ results: Record<string, unknown>[] }>(`/discover/${type}`, {
    watch_region: 'BR',
    with_watch_providers: providerId,
    sort_by: 'popularity.desc',
    page,
  });
}

export async function getRecentReleasesBR(type: 'movie' | 'tv', page = 1) {
  const sortField = type === 'movie' ? 'primary_release_date.desc' : 'first_air_date.desc';
  return tmdbFetch<{ results: Record<string, unknown>[] }>(`/discover/${type}`, {
    watch_region: 'BR',
    sort_by: sortField,
    'vote_count.gte': 10,
    page,
  });
}
