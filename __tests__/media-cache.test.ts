import { describe, it, expect } from 'vitest';
import { isScoreCacheValid, parseRottenTomatoesScore } from '@/lib/services/omdb';
import { imdbIdSchema, mediaIdSchema, searchQuerySchema } from '@/lib/validation/media';

describe('OMDb Cache & Parsing', () => {
  it('considera cache válido quando atualizado há menos de 7 dias', () => {
    const now = new Date('2026-12-19T12:00:00Z').getTime();
    const threeDaysAgo = new Date(now - 3 * 24 * 60 * 60 * 1000).toISOString();
    expect(isScoreCacheValid(threeDaysAgo, now)).toBe(true);
  });

  it('invalida cache com 7 dias ou mais ou nulo', () => {
    const now = new Date('2026-12-19T12:00:00Z').getTime();
    const eightDaysAgo = new Date(now - 8 * 24 * 60 * 60 * 1000).toISOString();
    expect(isScoreCacheValid(eightDaysAgo, now)).toBe(false);
    expect(isScoreCacheValid(null, now)).toBe(false);
  });

  it('extrai percentual do Rotten Tomatoes corretamente', () => {
    expect(
      parseRottenTomatoesScore([
        { Source: 'Internet Movie Database', Value: '8.5/10' },
        { Source: 'Rotten Tomatoes', Value: '92%' },
      ])
    ).toBe(92);
    expect(parseRottenTomatoesScore([])).toBeNull();
  });
});

describe('Validação de Parâmetros (Anti-SSRF & Paginação)', () => {
  it('rejeita tmdb_id inválido e imdb_id malformado', () => {
    expect(mediaIdSchema.safeParse('../../admin').success).toBe(false);
    expect(mediaIdSchema.safeParse('-10').success).toBe(false);
    expect(imdbIdSchema.safeParse('tt1234567').success).toBe(true);
    expect(imdbIdSchema.safeParse('http://evil.com').success).toBe(false);
  });

  it('rejeita paginação abusiva', () => {
    expect(searchQuerySchema.safeParse({ q: 'Matrix', page: 1000 }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: 'Matrix', page: 2 }).success).toBe(true);
  });
});
