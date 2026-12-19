'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

interface GroupRow {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
}

export default function GruposPage() {
  const supabase = createClient();
  const [query, setQuery] = useState('');
  const [groups, setGroups] = useState<GroupRow[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadGroups(search = '') {
    const res = await fetch(`/api/groups?q=${encodeURIComponent(search)}`);
    if (res.ok) {
      const data = await res.json();
      setGroups(data.groups ?? []);
    }
  }

  useEffect(() => {
    loadGroups();
  }, []);

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    const res = await fetch('/api/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, description }),
    });
    const data = await res.json();

    if (!res.ok) {
      setFeedback(data.error ?? 'Erro ao criar grupo.');
      return;
    }

    setName('');
    setDescription('');
    setFeedback(`Grupo "${data.group.name}" criado com sucesso!`);
    loadGroups(query);
  }

  async function handleRequestJoin(groupId: string) {
    setFeedback(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from('group_members').insert({
      group_id: groupId,
      user_id: user.id,
      role: 'MEMBER',
      permissions: {},
      status: 'PENDING',
    });

    if (error) {
      setFeedback(
        error.code === '23505'
          ? 'Você já solicitou entrada ou participa deste grupo.'
          : 'Não foi possível enviar a solicitação.'
      );
      return;
    }

    setFeedback('Solicitação enviada! Aguarde a aprovação de um administrador.');
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Grupos Privados</h1>
        <p className="text-sm text-[#9CA3AF]">
          Pesquise pelo nome único para solicitar entrada ou crie seu próprio cineclube.
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg bg-[#20242C] border border-[#F59E0B]/50 px-4 py-2.5 text-sm text-[#F9FAFB]">
          {feedback}
        </div>
      )}

      {/* Criar Grupo */}
      <form
        onSubmit={handleCreateGroup}
        className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-5 space-y-3"
      >
        <h2 className="font-semibold">Criar novo grupo</h2>
        <input
          type="text"
          required
          minLength={3}
          maxLength={80}
          placeholder="Nome único do grupo"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full rounded-lg bg-[#20242C] border border-[#2B303B] px-4 py-2 text-sm focus:outline-none focus:border-[#F59E0B]"
        />
        <textarea
          rows={2}
          maxLength={500}
          placeholder="Descrição opcional"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-lg bg-[#20242C] border border-[#2B303B] px-4 py-2 text-sm focus:outline-none focus:border-[#F59E0B]"
        />
        <button
          type="submit"
          className="rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-4 py-2 text-sm transition"
        >
          Criar grupo
        </button>
      </form>

      {/* Buscar Grupos */}
      <div className="space-y-4">
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Buscar grupo pelo nome..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 rounded-lg bg-[#20242C] border border-[#2B303B] px-4 py-2 text-sm focus:outline-none focus:border-[#F59E0B]"
          />
          <button
            type="button"
            onClick={() => loadGroups(query)}
            className="rounded-lg bg-white/10 hover:bg-white/15 px-4 py-2 text-sm transition"
          >
            Buscar
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {groups.map((group) => (
            <div
              key={group.id}
              className="rounded-xl bg-[#20242C] border border-[#2B303B] p-4 flex flex-col gap-3"
            >
              <div>
                <h3 className="font-semibold text-[#F9FAFB]">{group.name}</h3>
                {group.description && (
                  <p className="text-xs text-[#9CA3AF] mt-1 line-clamp-2">{group.description}</p>
                )}
              </div>
              <div className="mt-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleRequestJoin(group.id)}
                  className="rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-3 py-1.5 text-xs transition"
                >
                  Solicitar entrada
                </button>
                <Link
                  href={`/grupos/${group.id}`}
                  className="rounded-lg bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs transition"
                >
                  Gerenciar / Ver
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}