import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { searchQuerySchema } from '@/lib/validation/media';
import { searchTmdb } from '@/lib/services/tmdb';

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const parsed = searchQuerySchema.safeParse({
    q: searchParams.get('q'),
    page: searchParams.get('page') ?? 1,
    type: searchParams.get('type') ?? 'multi',
  });

  if (!parsed.success) {
    return NextResponse.json({ error: 'Parâmetros inválidos' }, { status: 400 });
  }

  try {
    const data = await searchTmdb(parsed.data.q, parsed.data.type, parsed.data.page);
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: 'Falha ao buscar catálogo' }, { status: 502 });
  }
}
