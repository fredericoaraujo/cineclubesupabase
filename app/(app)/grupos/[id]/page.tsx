import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Users, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { GroupOwnerActions } from '@/components/GroupOwnerActions';

interface MemberRow {
  user_id: string;
  role: string;
  status: string;
  profiles: { display_name: string | null } | null;
}

interface MediaRow {
  tmdb_id: number;
  media_type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
}

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) notFound();

  const { data: group } = await supabase
    .from('groups')
    .select(
      'id, name, description, owner_id, avatar_tmdb_id, avatar_media_type, avatar_poster_path, created_at'
    )
    .eq('id', id)
    .maybeSingle();

  if (!group) notFound();

  const [membersRes, reactionsRes] = await Promise.all([
    supabase
      .from('group_members')
      .select('user_id, role, status, profiles(display_name)')
      .eq('group_id', id)
      .order('role', { ascending: true }),
    supabase
      .from('reactions')
      .select(
        'id, tmdb_id, media_type, reaction, comment, created_at, profiles(display_name), media_items(tmdb_id, media_type, title, poster_path)'
      )
      .eq('group_id', id)
      .order('created_at', { ascending: false })
      .limit(20),
  ]);

  const members = (membersRes.data ?? []) as unknown as MemberRow[];
  const isOwner = group.owner_id === user.id;
  const reactions = reactionsRes.data ?? [];

  const hasLinkedAvatar =
    group.avatar_poster_path && group.avatar_media_type && group.avatar_tmdb_id;

  return (
    <div className="space-y-8">
      <Link
        href="/grupos"
        className="inline-flex items-center gap-2 text-sm text-[#9CA3AF] hover:text-[#F59E0B] transition"
      >
        <ArrowLeft size={16} /> Voltar para grupos
      </Link>

      {/* Cabeçalho do grupo */}
      <section className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            {group.avatar_poster_path ? (
              hasLinkedAvatar ? (
                <Link
                  href={`/titulo/${group.avatar_media_type}/${group.avatar_tmdb_id}`}
                  className="shrink-0"
                  title="Ver detalhes do título"
                >
                  <img
                    src={`https://image.tmdb.org/t/p/w185${group.avatar_poster_path}`}
                    alt={group.name}
                    className="w-14 h-20 rounded-xl object-cover border border-[#2B303B] hover:border-[#F59E0B] transition"
                  />
                </Link>
              ) : (
                <img
                  src={`https://image.tmdb.org/t/p/w185${group.avatar_poster_path}`}
                  alt={group.name}
                  className="w-14 h-20 rounded-xl object-cover border border-[#2B303B] shrink-0"
                />
              )
            ) : (
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B] shrink-0">
                <Users size={22} />
              </div>
            )}
            <div>
              <h1 className="text-2xl font-bold text-[#F9FAFB]">{group.name}</h1>
              <p className="text-xs text-[#9CA3AF]">
                {members.length} {members.length === 1 ? 'membro' : 'membros'}
              </p>
            </div>
          </div>

          {isOwner && (
            <span className="inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#F59E0B] font-medium">
              <ShieldCheck size={14} /> Dono do grupo
            </span>
          )}
        </div>

        {group.description && (
          <p className="text-sm text-[#D1D5DB] leading-relaxed">{group.description}</p>
        )}

        {isOwner && (
          <GroupOwnerActions
            group={{
              id: group.id,
              name: group.name,
              description: group.description,
              avatar_tmdb_id: group.avatar_tmdb_id ?? null,
              avatar_media_type:
                group.avatar_media_type === 'movie' || group.avatar_media_type === 'tv'
                  ? group.avatar_media_type
                  : null,
              avatar_poster_path: group.avatar_poster_path ?? null,
            }}
          />
        )}
      </section>

      {/* Membros */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#F9FAFB]">Membros</h2>
        {members.length === 0 ? (
          <p className="text-sm text-[#9CA3AF]">Nenhum membro listado ainda.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {members.map((m) => (
              <div
                key={m.user_id}
                className="rounded-xl bg-[#1A1D24] border border-[#2B303B] px-4 py-3 flex items-center justify-between"
              >
                <span className="text-sm text-[#F9FAFB] font-medium truncate">
                  {m.profiles?.display_name ?? 'Usuário'}
                </span>
                <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-[#20242C] text-[#9CA3AF]">
                  {m.role}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Avaliações no grupo */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#F9FAFB]">Atividade recente</h2>
        {reactions.length === 0 ? (
          <div className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-8 text-center space-y-2">
            <p className="text-[#F9FAFB] font-medium">Nenhuma avaliação neste grupo ainda</p>
            <p className="text-sm text-[#9CA3AF]">
              Abra um filme ou série no{' '}
              <Link href="/dashboard" className="text-[#F59E0B] hover:underline">
                dashboard
              </Link>{' '}
              e compartilhe sua reação com este grupo.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {reactions.map((row) => {
              const media = row.media_items as unknown as MediaRow | null;
              const author = row.profiles as unknown as { display_name: string | null } | null;
              const title = media?.title ?? `Título #${row.tmdb_id}`;
              const mediaType = media?.media_type ?? row.media_type;

              return (
                <Link
                  key={row.id}
                  href={`/titulo/${mediaType}/${row.tmdb_id}`}
                  className="flex gap-4 rounded-xl bg-[#1A1D24] border border-[#2B303B] hover:border-[#F59E0B] p-4 transition"
                >
                  {media?.poster_path && (
                    <img
                      src={`https://image.tmdb.org/t/p/w92${media.poster_path}`}
                      alt={title}
                      className="w-12 h-18 rounded-md object-cover shrink-0"
                    />
                  )}
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-medium text-[#F9FAFB] truncate">{title}</p>
                    <p className="text-xs text-[#9CA3AF]">
                      {author?.display_name ?? 'Membro'} • {row.reaction}
                    </p>
                    {row.comment && (
                      <p className="text-sm text-[#D1D5DB] line-clamp-2">{row.comment}</p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}