import { z } from 'zod';

export const createReactionSchema = z
  .object({
    tmdbId: z.number().int().positive(),
    mediaType: z.enum(['movie', 'tv']),
    reaction: z.enum(['LOVED', 'LIKED', 'DISLIKED']),
    note: z.string().trim().max(500, 'A observação deve ter no máximo 500 caracteres.').optional().nullable(),
    visibility: z.enum(['PRIVATE', 'GROUP']),
    groupId: z.string().uuid().optional().nullable(),
  })
  .refine(
    (data) =>
      (data.visibility === 'PRIVATE' && !data.groupId) ||
      (data.visibility === 'GROUP' && !!data.groupId),
    {
      message: 'Selecione um grupo para observações visíveis ao grupo.',
      path: ['groupId'],
    }
  );