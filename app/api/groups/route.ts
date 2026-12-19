import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { createGroupSchema } from '@/lib/validation/groups';

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') ?? '').trim().slice(0, 80);

  let query = supabase
    .from('groups')
    .select('id, name, description, owner_id, created_at')
    .order('name', { ascending: true })
    .limit(20);

  if (q.length > 0) {
    query = query.ilike('name', `%${q}%`);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: 'Falha ao buscar grupos' }, { status: 500 });
  }

  return NextResponse.json({ groups: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = createGroupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Dados inválidos' },
      { status: 400 }
    );
  }

  // Nota: na Fatia 6, a chamada à API externa de moderação entrará aqui antes do insert.

  const { data, error } = await supabase
    .from('groups')
    .insert({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      owner_id: user.id,
    })
    .select('id, name, description, owner_id, created_at')
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Já existe um grupo com esse nome. Escolha outro.' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Falha ao criar grupo' }, { status: 500 });
  }

  return NextResponse.json({ group: data }, { status: 201 });
}