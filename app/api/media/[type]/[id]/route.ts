import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { mediaIdSchema, mediaTypeSchema } from '@/lib/validation/media';
import { getOrUpdateMediaItem } from '@/lib/services/media-cache';

export async function GET(
  _request: Request,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const params = await context.params;
  const parsedType = mediaTypeSchema.safeParse(params.type);
  const parsedId = mediaIdSchema.safeParse(params.id);

  if (!parsedType.success || !parsedId.success) {
    return NextResponse.json({ error: 'Parâmetros inválidos' }, { status: 400 });
  }

  try {
    const result = await getOrUpdateMediaItem(parsedType.data, parsedId.data);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: 'Falha ao carregar detalhes' }, { status: 502 });
  }
}
