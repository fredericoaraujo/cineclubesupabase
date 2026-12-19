import Link from 'next/link';
import { Heart, ThumbsUp, ThumbsDown } from 'lucide-react';

export interface MediaCardProps {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  title: string;
  posterPath?: string | null;
  rottenTomatoesScore?: number | null;
  internalStats?: { loved: number; liked: number; disliked: number };
  subtitle?: string;
}

export function MediaCard({
  tmdbId,
  mediaType,
  title,
  posterPath,
  rottenTomatoesScore,
  internalStats,
  subtitle,
}: MediaCardProps) {
  const imageUrl = posterPath
    ? `https://image.tmdb.org/t/p/w342${posterPath}`
    : null;

  return (
    <Link
      href={`/titulo/${mediaType}/${tmdbId}`}
      className="group rounded-xl bg-[#20242C] border border-[#2B303B] overflow-hidden hover:border-[#F59E0B] transition flex flex-col"
    >
      <div className="relative aspect-[2/3] bg-[#1A1D24]">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-[#9CA3AF] p-2 text-center">
            Sem pôster
          </div>
        )}

        {typeof rottenTomatoesScore === 'number' && (
          <span className="absolute top-2 right-2 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-[#F9FAFB] border border-[#2B303B]">
            🍅 {rottenTomatoesScore}%
          </span>
        )}
      </div>

      <div className="p-3 flex flex-col gap-2 flex-1">
        <div>
          <h3 className="text-sm font-semibold text-[#F9FAFB] line-clamp-1">{title}</h3>
          {subtitle && <p className="text-xs text-[#9CA3AF]">{subtitle}</p>}
        </div>

        {internalStats && (
          <div className="mt-auto flex items-center gap-3 text-[11px] text-[#9CA3AF]">
            <span className="flex items-center gap-1"><Heart size={12} className="text-[#F59E0B]" /> {internalStats.loved}</span>
            <span className="flex items-center gap-1"><ThumbsUp size={12} /> {internalStats.liked}</span>
            <span className="flex items-center gap-1"><ThumbsDown size={12} /> {internalStats.disliked}</span>
          </div>
        )}
      </div>
    </Link>
  );
}
