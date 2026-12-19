'use client';

import { useState } from 'react';
import { Heart, ThumbsUp, ThumbsDown } from 'lucide-react';

interface GroupOption {
  id: string;
  name: string;
}

export function ReactionForm({
  tmdbId,
  mediaType,
  userGroups,
}: {
  tmdbId: number;
  mediaType: 'movie' | 'tv';
  userGroups: GroupOption[];
}) {
  const [reaction, setReaction] = useState<'LOVED' | 'LIKED' | 'DISLIKED'>('LOVED');
  const [note, setNote] = useState('');
  const [visibility, setVisibility] = useState<'PRIVATE' | 'GROUP'>('PRIVATE');
  const [groupId, setGroupId] = useState(userGroups[0]?.id ?? '');
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setLoading(true);

    try {
      const res = await fetch('/api/reactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tmdbId,
          mediaType,
          reaction,
          note: note.trim() || null,
          visibility,
          groupId: visibility === 'GROUP' ? groupId : null,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessage({ type: 'err', text: data.error ?? 'Erro ao salvar avaliação.' });
        return;
      }

      setNote('');
      setMessage({ type: 'ok', text: 'Avaliação salva com sucesso!' });
    } catch {
      setMessage({ type: 'err', text: 'Erro de conexão. Tente novamente.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl bg-[#20242C] border border-[#2B303B] p-4 space-y-4"
    >
      <h3 className="font-semibold text-sm">Sua avaliação</h3>

      <div className="flex gap-2">
        {[
          { key: 'LOVED', label: 'Amei', icon: Heart },
          { key: 'LIKED', label: 'Gostei', icon: ThumbsUp },
          { key: 'DISLIKED', label: 'Não gostei', icon: ThumbsDown },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setReaction(key as 'LOVED' | 'LIKED' | 'DISLIKED')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border transition ${
              reaction === key
                ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#F59E0B] font-semibold'
                : 'border-[#2B303B] bg-[#1A1D24] text-[#9CA3AF]'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      <textarea
        rows={3}
        maxLength={500}
        placeholder="Escreva uma observação opcional (respeitosa)..."
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full rounded-lg bg-[#1A1D24] border border-[#2B303B] px-3 py-2 text-sm focus:outline-none focus:border-[#F59E0B]"
      />

      <div className="flex flex-wrap items-center gap-3 text-xs">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="radio"
            checked={visibility === 'PRIVATE'}
            onChange={() => setVisibility('PRIVATE')}
            className="accent-[#F59E0B]"
          />
          Somente eu
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="radio"
            checked={visibility === 'GROUP'}
            disabled={userGroups.length === 0}
            onChange={() => setVisibility('GROUP')}
            className="accent-[#F59E0B]"
          />
          Compartilhar com grupo
        </label>

        {visibility === 'GROUP' && userGroups.length > 0 && (
          <select
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            className="rounded-lg bg-[#1A1D24] border border-[#2B303B] px-2.5 py-1 text-xs"
          >
            {userGroups.map((g) => (
              <option key={g.id} value={g.id}>{g.name}</option>
            ))}
          </select>
        )}
      </div>

      {message && (
        <p className={`text-xs ${message.type === 'ok' ? 'text-emerald-400' : 'text-red-400'}`}>
          {message.text}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-4 py-2 text-sm disabled:opacity-50"
      >
        {loading ? 'Validando...' : 'Salvar avaliação'}
      </button>
    </form>
  );
}