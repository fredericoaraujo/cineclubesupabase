'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2, X, UserPlus, Check, Copy } from 'lucide-react';
import {
  GroupAvatarPicker,
  type SelectedAvatarMedia,
} from '@/components/GroupAvatarPicker';

interface GroupOwnerActionsProps {
  group: {
    id: string;
    name: string;
    description: string | null;
    avatar_tmdb_id: number | null;
    avatar_media_type: 'movie' | 'tv' | null;
    avatar_poster_path: string | null;
  };
}

export function GroupOwnerActions({ group }: GroupOwnerActionsProps) {
  const router = useRouter();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(group.name);
  const [description, setDescription] = useState(group.description ?? '');
  const [avatarMedia, setAvatarMedia] = useState<SelectedAvatarMedia | null>(
    group.avatar_tmdb_id && group.avatar_media_type && group.avatar_poster_path
      ? {
          tmdb_id: group.avatar_tmdb_id,
          media_type: group.avatar_media_type,
          title: group.name,
          poster_path: group.avatar_poster_path,
        }
      : null
  );

  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [isInviting, setIsInviting] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteSuccess, setInviteSuccess] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch(`/api/groups/${group.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: description || undefined,
          avatar_tmdb_id: avatarMedia?.tmdb_id ?? null,
          avatar_media_type: avatarMedia?.media_type ?? null,
          avatar_poster_path: avatarMedia?.poster_path ?? null,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao salvar alterações.');
      }

      setIsEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar grupo.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);

    try {
      const res = await fetch(`/api/groups/${group.id}`, {
        method: 'DELETE',
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao fechar grupo.');
      }

      router.push('/grupos');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao fechar grupo.');
      setDeleting(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setInviting(true);
    setError(null);
    setInviteSuccess(null);

    try {
      const res = await fetch(`/api/groups/${group.id}/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail.trim() }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Falha ao convidar membro.');
      }

      setInviteSuccess(`Usuário ${data.email} adicionado ao grupo!`);
      setInviteEmail('');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao convidar membro.');
    } finally {
      setInviting(false);
    }
  }

  async function handleCopyInviteLink() {
    const url = `${window.location.origin}/grupos/${group.id}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  return (
    <div className="pt-4 border-t border-[#2B303B] space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setIsEditing((prev) => !prev);
            setIsInviting(false);
            setConfirmDelete(false);
            setError(null);
            setInviteSuccess(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#20242C] hover:bg-[#2B303B] border border-[#2B303B] px-3 py-1.5 text-xs font-medium text-[#F9FAFB] transition"
        >
          {isEditing ? <X size={14} /> : <Pencil size={14} />}
          {isEditing ? 'Cancelar edição' : 'Editar informações'}
        </button>

        <button
          type="button"
          onClick={() => {
            setIsInviting((prev) => !prev);
            setIsEditing(false);
            setConfirmDelete(false);
            setError(null);
            setInviteSuccess(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 border border-[#F59E0B]/30 px-3 py-1.5 text-xs font-medium text-[#F59E0B] transition"
        >
          {isInviting ? <X size={14} /> : <UserPlus size={14} />}
          {isInviting ? 'Fechar convite' : 'Convidar membro'}
        </button>

        <button
          type="button"
          onClick={() => {
            setConfirmDelete((prev) => !prev);
            setIsEditing(false);
            setIsInviting(false);
            setError(null);
            setInviteSuccess(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-400 transition"
        >
          <Trash2 size={14} />
          Fechar grupo
        </button>
      </div>

      {error && (
        <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      {inviteSuccess && (
        <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-2">
          {inviteSuccess}
        </p>
      )}

      {isInviting && (
        <form
          onSubmit={handleInvite}
          className="rounded-xl bg-[#111317] border border-[#2B303B] p-4 space-y-3"
        >
          <p className="text-xs text-[#9CA3AF]">
            Convide pelo e-mail de uma conta já cadastrada no CineClube ou copie o link do grupo:
          </p>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="email"
              required
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="amigo@email.com"
              className="flex-1 rounded-lg bg-[#1A1D24] border border-[#2B303B] px-3 py-2 text-sm text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#F59E0B]"
            />
            <button
              type="submit"
              disabled={inviting}
              className="rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-4 py-2 text-xs transition disabled:opacity-50"
            >
              {inviting ? 'Convidando...' : 'Enviar convite'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopyInviteLink}
            className="inline-flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-[#F9FAFB] transition"
          >
            {copiedLink ? (
              <>
                <Check size={14} className="text-emerald-400" />
                Link copiado!
              </>
            ) : (
              <>
                <Copy size={14} />
                Copiar link do grupo
              </>
            )}
          </button>
        </form>
      )}

      {isEditing && (
        <form
          onSubmit={handleSave}
          className="rounded-xl bg-[#111317] border border-[#2B303B] p-4 space-y-3"
        >
          <input
            type="text"
            required
            minLength={3}
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome do grupo"
            className="w-full rounded-lg bg-[#1A1D24] border border-[#2B303B] px-3 py-2 text-sm text-[#F9FAFB] focus:outline-none focus:border-[#F59E0B]"
          />
          <textarea
            rows={2}
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descrição opcional"
            className="w-full rounded-lg bg-[#1A1D24] border border-[#2B303B] px-3 py-2 text-sm text-[#F9FAFB] focus:outline-none focus:border-[#F59E0B]"
          />

          <GroupAvatarPicker value={avatarMedia} onChange={setAvatarMedia} />

          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-4 py-1.5 text-xs transition disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="rounded-lg bg-[#20242C] hover:bg-[#2B303B] px-4 py-1.5 text-xs text-[#D1D5DB] transition"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {confirmDelete && (
        <div className="rounded-xl bg-[#111317] border border-rose-500/30 p-4 space-y-3">
          <p className="text-sm text-[#D1D5DB]">
            Tem certeza que deseja fechar o grupo{' '}
            <strong className="text-[#F9FAFB]">{group.name}</strong>? Essa ação é permanente e
            remove o grupo e seus vínculos.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDelete}
              disabled={deleting}
              className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold px-4 py-1.5 text-xs transition disabled:opacity-50"
            >
              {deleting ? 'Fechando...' : 'Sim, fechar grupo'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              disabled={deleting}
              className="rounded-lg bg-[#20242C] hover:bg-[#2B303B] px-4 py-1.5 text-xs text-[#D1D5DB] transition"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}