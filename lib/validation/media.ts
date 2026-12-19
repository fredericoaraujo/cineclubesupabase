import { z } from 'zod';

export const mediaTypeSchema = z.enum(['movie', 'tv']);

export const mediaIdSchema = z.coerce
  .number()
  .int()
  .positive()
  .max(999_999_999);

export const imdbIdSchema = z.string().regex(/^tt[0-9]+$/);

export const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(100),
  page: z.coerce.number().int().min(1).max(10).default(1),
  type: z.enum(['multi', 'movie', 'tv']).default('multi'),
});

export const providerFilterSchema = z.object({
  // IDs comuns no TMDB (região BR): Netflix=8, Prime=119, Max=1899, Disney+=337, AppleTV+=350
  providerId: z.coerce.number().int().positive().default(8),
  type: mediaTypeSchema.default('movie'),
  page: z.coerce.number().int().min(1).max(5).default(1),
});
