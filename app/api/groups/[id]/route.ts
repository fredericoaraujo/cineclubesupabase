import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createGroupSchema } from '@/lib/validation/groups';

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createGroupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' },
      { status: 400 }
    );
  }

  // Só o dono pode atualizar o grupo
  const { data: existing, error: fetchError } = await supabase
    .from('groups')
    .select('id, owner_id')
    .eq('id', id)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json({ error: 'Grupo não encontrado' }, { status: 404 });
  }

  if (existing.owner_id !== user.id) {
    return NextResponse.json(
      { error: 'Apenas o dono pode editar este grupo' },
      { status: 403 }
    );
  }

  const { data, error } = await supabase
    .from('groups')
    .update({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      avatar_tmdb_id: parsed.data.avatar_tmdb_id ?? null,
      avatar_media_type: parsed.data.avatar_media_type ?? null,
      avatar_poster_path: parsed.data.avatar_poster_path ?? null,
    })
    .eq('id', id)
    .eq('owner_id', user.id)
    .select(
      'id, name, description, owner_id, avatar_tmdb_id, avatar_media_type, avatar_poster_path, created_at'
    )
    .single();

  if (error) {
    console.error('[PATCH /api/groups/[id]] Erro ao atualizar grupo:', error);

    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Já existe um grupo com esse nome. Escolha outro.' },
        { status: 409 }
      );
    }

    return NextResponse.json({ error: 'Falha ao atualizar grupo' }, { status: 500 });
  }

  return NextResponse.json({ group: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  const { data: existing, error: fetchError } = await supabase
    .from('groups')
    .select('id, owner_id')
    .eq('id', id)
    .maybeSingle();

  if (fetchError || !existing) {
    return NextResponse.json({ error: 'Grupo não encontrado' }, { status: 404 });
  }

  if (existing.owner_id !== user.id) {
    return NextResponse.json(
      { error: 'Apenas o dono pode fechar este grupo' },
      { status: 403 }
    );
  }

  const { error } = await supabase
    .from('groups')
    .delete()
    .eq('id', id)
    .eq('owner_id', user.id);

  if (error) {
    console.error('[DELETE /api/groups/[id]] Erro ao excluir grupo:', error);
    return NextResponse.json({ error: 'Falha ao fechar o grupo' }, { status: 500 });
  }

  return NextResponse.json({ deleted: true });
}