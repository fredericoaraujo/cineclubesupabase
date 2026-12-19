'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

interface EpisodeChecklistProps {
  tmdbId: number;
  seasonNumber: number;
  episodeCount: number;
  initialWatched: number[];
}

export function EpisodeChecklist({
  tmdbId,
  seasonNumber,
  episodeCount,
  initialWatched,
}: EpisodeChecklistProps) {
  const supabase = createClient();
  const [watched, setWatched] = useState<number[]>(initialWatched);
  const [busy, setBusy] = useState(false);

  const episodes = Array.from({ length: episodeCount }, (_, i) => i + 1);
  const missing = episodeCount - watched.length;

  async function toggleEpisode(ep: number) {
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (watched.includes(ep)) {
      await supabase
        .from('episode_progress')
        .delete()
        .eq('user_id', user.id)
        .eq('tmdb_id', tmdbId)
        .eq('season_number', seasonNumber)
        .eq('episode_number', ep);
      setWatched((prev) => prev.filter((item) => item !== ep));
    } else {
      await supabase.from('episode_progress').insert({
        user_id: user.id,
        tmdb_id: tmdbId,
        season_number: seasonNumber,
        episode_number: ep,
      });
      setWatched((prev) => [...prev, ep]);
    }
    setBusy(false);
  }

  async function markAllSeason() {
    setBusy(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const payload = episodes.map((ep) => ({
      user_id: user.id,
      tmdb_id: tmdbId,
      season_number: seasonNumber,
      episode_number: ep,
    }));

    await supabase.from('episode_progress').upsert(payload, {
      onConflict: 'user_id,tmdb_id,season_number,episode_number',
    });
    setWatched(episodes);
    setBusy(false);
  }

  return (
    <div className="rounded-xl bg-[#20242C] border border-[#2B303B] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-sm">Temporada {seasonNumber}</h3>
          <p className="text-xs text-[#9CA3AF]">
            {missing === 0
              ? 'Temporada concluída'
              : `Faltam ${missing} episódio(s) de ${episodeCount}`}
          </p>
        </div>
        {missing > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={markAllSeason}
            className="text-xs px-3 py-1.5 rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold disabled:opacity-50"
          >
            Marcar temporada inteira
          </button>
        )}
      </div>

      <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
        {episodes.map((ep) => {
          const isDone = watched.includes(ep);
          return (
            <button
              key={ep}
              type="button"
              disabled={busy}
              onClick={() => toggleEpisode(ep)}
              className={`rounded-lg py-2 text-xs font-medium border transition ${
                isDone
                  ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B]'
                  : 'bg-[#1A1D24] border-[#2B303B] text-[#9CA3AF] hover:border-[#F59E0B]/50'
              }`}
            >
              E{ep}
            </button>
          );
        })}
      </div>
    </div>
  );
}