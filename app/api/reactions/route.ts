import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createReactionSchema } from '@/lib/validation/reactions';
import { moderateText } from '@/lib/services/moderation';

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createReactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' },
      { status: 400 }
    );
  }

  // Moderação obrigatória server-side (fail-closed)
  if (parsed.data.note && parsed.data.note.length > 0) {
    const mod = await moderateText(parsed.data.note);
    if (!mod.allowed) {
      return NextResponse.json(
        { error: mod.reason ?? 'O texto contém conteúdo ofensivo e não pôde ser salvo.' },
        { status: 422 }
      );
    }
  }

  const { data, error } = await supabase
    .from('media_reactions')
    .insert({
      user_id: user.id,
      tmdb_id: parsed.data.tmdbId,
      media_type: parsed.data.mediaType,
      reaction: parsed.data.reaction,
      note: parsed.data.note || null,
      visibility: parsed.data.visibility,
      group_id: parsed.data.visibility === 'GROUP' ? parsed.data.groupId : null,
    })
    .select('id, reaction, note, visibility, group_id, created_at')
    .single();

  if (error) {
    return NextResponse.json({ error: 'Não foi possível salvar sua avaliação.' }, { status: 403 });
  }

  return NextResponse.json({ reaction: data }, { status: 201 });
}