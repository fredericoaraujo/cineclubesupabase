import { NextResponse } from 'next/server';
import { createClient as createAdminClient } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      { error: 'Configuração de servidor ausente para exclusão de conta.' },
      { status: 500 }
    );
  }

  const adminClient = createAdminClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Remove o usuário do auth.users (dispara ON DELETE CASCADE nas tabelas vinculadas)
  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id);

  if (deleteError) {
    console.error('[DELETE /api/lgpd/account] Erro ao excluir usuário:', deleteError);
    return NextResponse.json(
      {
        error: 'Não foi possível excluir sua conta no momento.',
        ...(process.env.NODE_ENV !== 'production' && { details: deleteError.message }),
      },
      { status: 500 }
    );
  }

  // Encerra a sessão local (limpa cookies)
  await supabase.auth.signOut();

  return NextResponse.json({ deleted: true }, { status: 200 });
}