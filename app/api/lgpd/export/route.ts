import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Não autenticado' }, { status: 401 });
  }

  const [profile, memberships, watchlist, episodes, reactions] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('group_members').select('*').eq('user_id', user.id),
    supabase.from('user_watchlist').select('*').eq('user_id', user.id),
    supabase.from('episode_progress').select('*').eq('user_id', user.id),
    supabase.from('media_reactions').select('*').eq('user_id', user.id),
  ]);

  const payload = {
    exported_at_utc: new Date().toISOString(),
    user_id: user.id,
    email: user.email,
    profile: profile.data,
    groups: memberships.data ?? [],
    watchlist: watchlist.data ?? [],
    episode_progress: episodes.data ?? [],
    reactions: reactions.data ?? [],
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="meus-dados-cineclube.json"',
    },
  });
}
