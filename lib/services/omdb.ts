import 'server-only';
import { imdbIdSchema } from '@/lib/validation/media';

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// Lock simples em memória para deduplicar chamadas simultâneas ao mesmo imdb_id
const inFlightRequests = new Map<string, Promise<number | null>>();

export function isScoreCacheValid(scoresUpdatedAt: string | null | undefined, now = Date.now()): boolean {
  if (!scoresUpdatedAt) return false;
  const updatedMs = new Date(scoresUpdatedAt).getTime();
  if (Number.isNaN(updatedMs)) return false;
  return now - updatedMs < SEVEN_DAYS_MS;
}

export function parseRottenTomatoesScore(ratings?: Array<{ Source: string; Value: string }>): number | null {
  if (!ratings) return null;
  const rt = ratings.find((r) => r.Source === 'Rotten Tomatoes');
  if (!rt?.Value) return null;
  const match = rt.Value.match(/^(\d{1,3})%$/);
  if (!match) return null;
  const score = Number(match[1]);
  return score >= 0 && score <= 100 ? score : null;
}

export async function fetchRottenTomatoesScore(imdbId: string): Promise<number | null> {
  const parsed = imdbIdSchema.safeParse(imdbId);
  if (!parsed.success) return null;

  const existing = inFlightRequests.get(parsed.data);
  if (existing) return existing;

  const promise = (async () => {
    try {
      const url = new URL('https://www.omdbapi.com/');
      url.searchParams.set('i', parsed.data);
      url.searchParams.set('apikey', process.env.OMDB_API_KEY!);

      const res = await fetch(url.toString(), { cache: 'no-store' });
      if (!res.ok) return null;

      const data = (await res.json()) as {
        Response?: string;
        Ratings?: Array<{ Source: string; Value: string }>;
      };
      if (data.Response !== 'True') return null;

      return parseRottenTomatoesScore(data.Ratings);
    } catch {
      return null;
    } finally {
      inFlightRequests.delete(parsed.data);
    }
  })();

  inFlightRequests.set(parsed.data, promise);
  return promise;
}
