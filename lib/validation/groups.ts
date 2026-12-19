import { z } from 'zod';

export const createGroupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'O nome deve ter pelo menos 3 caracteres.')
    .max(80, 'O nome deve ter no máximo 80 caracteres.'),
  description: z
    .string()
    .trim()
    .max(500, 'A descrição deve ter no máximo 500 caracteres.')
    .optional(),
  avatar_tmdb_id: z.number().int().positive().nullable().optional(),
  avatar_media_type: z.enum(['movie', 'tv']).nullable().optional(),
  avatar_poster_path: z.string().trim().max(200).nullable().optional(),
});