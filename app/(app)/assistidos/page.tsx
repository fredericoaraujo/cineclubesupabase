import { createClient } from '@/lib/supabase/server';
import { LocalDate } from '@/components/LocalDate';
import Link from 'next/link';

export default async function AssistidosPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: items } = await supabase
    .from('user_watchlist')
    .select('tmdb_id, media_type, watched_at, media_items(title_pt, poster_path)')
    .eq('user_id', user!.id)
    .eq('status', 'WATCHED')
    .order('watched_at', { ascending: false });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Assistidos</h1>

      {!items?.length ? (
        <p className="text-sm text-[#9CA3AF]">Você ainda não marcou nenhum título como assistido.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((row) => {
            const media = row.media_items as unknown as { title_pt: string; poster_path: string | null } | null;
            return (
              <Link
                key={`${row.media_type}-${row.tmdb_id}`}
                href={`/titulo/${row.media_type}/${row.tmdb_id}`}
                className="flex gap-3 rounded-xl bg-[#20242C] border border-[#2B303B] p-3 hover:border-[#F59E0B] transition"
              >
                {media?.poster_path && (
                  <img
                    src={`https://image.tmdb.org/t/p/w154${media.poster_path}`}
                    alt={media.title_pt}
                    className="w-16 h-24 object-cover rounded-lg"
                  />
                )}
                <div className="flex flex-col justify-between">
                  <span className="font-semibold text-sm">{media?.title_pt || 'Título'}</span>
                  <span className="text-xs text-[#9CA3AF]">
                    Concluído em <LocalDate utcDate={row.watched_at} withTime />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}