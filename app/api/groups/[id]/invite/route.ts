import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const inviteBodySchema = z.object({
  targetUserId: z.string().uuid(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });

  const { id: groupId } = await context.params;
  if (!z.string().uuid().safeParse(groupId).success) {
    return NextResponse.json({ error: 'ID de grupo inválido' }, { status: 400 });
  }

  const body = await request.json().catch(() => null);
  const parsed = inviteBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Usuário alvo inválido' }, { status: 400 });
  }

  // Checagem explícita de propriedade (OWNER) antes de gerar token
  const { data: group } = await supabase
    .from('groups')
    .select('owner_id')
    .eq('id', groupId)
    .maybeSingle();

  if (!group || group.owner_id !== user.id) {
    return NextResponse.json(
      { error: 'Apenas o criador (OWNER) do grupo pode convidar membros diretamente.' },
      { status: 403 }
    );
  }

  const inviteToken = randomUUID();
  const { error } = await supabase.from('group_members').insert({
    group_id: groupId,
    user_id: parsed.data.targetUserId,
    role: 'MEMBER',
    permissions: {},
    status: 'INVITED',
    invite_token: inviteToken,
  });

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'Usuário já possui vínculo com este grupo.' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Não foi possível gerar o convite.' }, { status: 500 });
  }

  return NextResponse.json({
    inviteUrl: `/convite/${inviteToken}`,
    inviteToken,
  }, { status: 201 });
}