import Link from 'next/link';
import { Heart } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';

interface MediaItemRow {
  tmdb_id: number;
  media_type: 'movie' | 'tv';
  title: string;
  poster_path: string | null;
  release_year: number | null;
}

export default async function LovedPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: reactions } = user
    ? await supabase
        .from('reactions')
        .select('id, tmdb_id, media_type, comment, created_at, media_items(tmdb_id, media_type, title, poster_path, release_year)')
        .eq('user_id', user.id)
        .eq('reaction', 'LOVE')
        .order('created_at', { ascending: false })
    : { data: [] };

  const items = reactions ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-rose-500/15 text-rose-400">
          <Heart size={20} className="fill-rose-400/30" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#F9FAFB]">Amei</h1>
          <p className="text-sm text-[#9CA3AF]">
            Seus filmes e séries favoritos ({items.length})
          </p>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-8 text-center space-y-2">
          <p className="text-[#F9FAFB] font-medium">Nenhum título favoritado ainda</p>
          <p className="text-sm text-[#9CA3AF]">
            Abra qualquer filme ou série no{' '}
            <Link href="/dashboard" className="text-[#F59E0B] hover:underline">
              dashboard
            </Link>{' '}
            e marque como “Amei” para ele aparecer aqui.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {items.map((row) => {
            const media = row.media_items as unknown as MediaItemRow | null;
            const title = media?.title ?? `Título #${row.tmdb_id}`;
            const posterPath = media?.poster_path;
            const mediaType = media?.media_type ?? row.media_type;

            return (
              <Link
                key={row.id}
                href={`/titulo/${mediaType}/${row.tmdb_id}`}
                className="group rounded-xl overflow-hidden bg-[#1A1D24] border border-[#2B303B] hover:border-[#F59E0B] transition flex flex-col"
              >
                <div className="aspect-[2/3] bg-[#20242C] overflow-hidden">
                  {posterPath ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w342${posterPath}`}
                      alt={title}
                      className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-[#9CA3AF] px-3 text-center">
                      Sem pôster
                    </div>
                  )}
                </div>
                <div className="p-3 space-y-1">
                  <p className="text-sm font-medium text-[#F9FAFB] line-clamp-1">{title}</p>
                  <p className="text-xs text-[#9CA3AF]">
                    {mediaType === 'tv' ? 'Série' : 'Filme'}
                    {media?.release_year ? ` • ${media.release_year}` : ''}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}