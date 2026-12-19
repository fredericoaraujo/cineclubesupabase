import { describe, it, expect, vi, afterEach } from 'vitest';
import { createReactionSchema } from '@/lib/validation/reactions';
import { moderateText } from '@/lib/services/moderation';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Validação de Reações e Visibilidade', () => {
  it('exige groupId quando visibilidade é GROUP', () => {
    const res = createReactionSchema.safeParse({
      tmdbId: 550,
      mediaType: 'movie',
      reaction: 'LOVED',
      visibility: 'GROUP',
      groupId: null,
    });
    expect(res.success).toBe(false);
  });

  it('rejeita groupId quando visibilidade é PRIVATE', () => {
    const res = createReactionSchema.safeParse({
      tmdbId: 550,
      mediaType: 'movie',
      reaction: 'LIKED',
      visibility: 'PRIVATE',
      groupId: '11111111-1111-4111-8111-111111111111',
    });
    expect(res.success).toBe(false);
  });
});

describe('Moderação Fail-Closed', () => {
  it('bloqueia gravação se a API externa falhar (HTTP 500)', async () => {
    process.env.GEMINI_API_KEY = 'fake-key';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }));

    const result = await moderateText('Texto qualquer');
    expect(result.allowed).toBe(false);
  });
});