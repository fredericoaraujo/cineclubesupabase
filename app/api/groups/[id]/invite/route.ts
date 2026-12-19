import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

const inviteSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido.'),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: groupId } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = inviteSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'E-mail inválido' },
      { status: 400 }
    );
  }

  // Confirma que o grupo existe e pertence ao usuário logado
  const { data: group, error: groupError } = await supabase
    .from('groups')
    .select('id, owner_id')
    .eq('id', groupId)
    .maybeSingle();

  if (groupError || !group) {
    return NextResponse.json({ error: 'Grupo não encontrado' }, { status: 404 });
  }

  if (group.owner_id !== user.id) {
    return NextResponse.json(
      { error: 'Apenas o dono pode convidar membros para este grupo' },
      { status: 403 }
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: 'Configuração de servidor ausente para convites.' },
      { status: 500 }
    );
  }

  const adminClient = createAdminClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Busca o usuário pelo e-mail no auth.users (apenas no servidor)
  const targetEmail = parsed.data.email.toLowerCase();
  const { data: usersData, error: listError } = await adminClient.auth.admin.listUsers();

  if (listError) {
    console.error('[POST /api/groups/[id]/invite] Erro ao buscar usuários:', listError);
    return NextResponse.json(
      { error: 'Erro ao localizar usuário no servidor.' },
      { status: 500 }
    );
  }

  const invitedUser = usersData.users.find(
    (u) => u.email?.toLowerCase() === targetEmail
  );

  if (!invitedUser) {
    return NextResponse.json(
      { error: 'Nenhuma conta encontrada com esse e-mail no CineClube.' },
      { status: 404 }
    );
  }

  // Garante que o profile exista antes de inserir em group_members
  await adminClient.from('profiles').upsert(
    {
      id: invitedUser.id,
      display_name:
        (invitedUser.user_metadata?.display_name as string | undefined) ||
        targetEmail.split('@')[0],
    },
    { onConflict: 'id', ignoreDuplicates: true }
  );

  const { error: insertError } = await adminClient.from('group_members').insert({
    group_id: groupId,
    user_id: invitedUser.id,
    role: 'MEMBER',
    status: 'ACTIVE',
  });

  if (insertError) {
    if (insertError.code === '23505') {
      return NextResponse.json(
        { error: 'Este usuário já participa ou já foi convidado para o grupo.' },
        { status: 409 }
      );
    }
    console.error('[POST /api/groups/[id]/invite] Erro ao adicionar membro:', insertError);
    return NextResponse.json(
      { error: 'Falha ao adicionar membro ao grupo.' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    invited: true,
    email: targetEmail,
  });
}