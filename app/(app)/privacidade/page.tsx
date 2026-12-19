'use client';

import { useState } from 'react';
import { Shield, Download, Trash2 } from 'lucide-react';

export default function PrivacyPage() {
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleExport() {
    setExporting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch('/api/lgpd/export');
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Falha ao exportar seus dados.');
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cineclube-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      setSuccess('Download dos seus dados iniciado com sucesso.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao exportar dados.');
    } finally {
      setExporting(false);
    }
  }

  async function handleDeleteAccount() {
    if (confirmText.trim().toUpperCase() !== 'EXCLUIR') return;

    setDeleting(true);
    setDeleteError(null);

    try {
      const res = await fetch('/api/lgpd/account', { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Falha ao excluir conta.');
      }

      window.location.href = '/login';
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Erro ao excluir conta.');
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B]">
          <Shield size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#F9FAFB]">Privacidade / LGPD</h1>
          <p className="text-sm text-[#9CA3AF]">
            Gerencie seus dados pessoais e consentimento no CineClube
          </p>
        </div>
      </div>

      {/* Exportação de dados */}
      <section className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-[#F9FAFB]">Portabilidade de dados</h2>
          <p className="text-sm text-[#9CA3AF]">
            Baixe uma cópia em formato JSON contendo seu perfil, grupos, avaliações, lista “Quero ver” e progresso de episódios.
          </p>
        </div>

        {error && (
          <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5">
            {error}
          </p>
        )}
        {success && (
          <p className="text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-4 py-2.5">
            {success}
          </p>
        )}

        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-5 py-2.5 text-sm transition disabled:opacity-50"
        >
          <Download size={16} />
          {exporting ? 'Gerando arquivo...' : 'Exportar meus dados (JSON)'}
        </button>
      </section>

      {/* Uso de dados */}
      <section className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-6 space-y-3">
        <h2 className="text-lg font-semibold text-[#F9FAFB]">Como seus dados são usados</h2>
        <ul className="space-y-2 text-sm text-[#D1D5DB] list-disc list-inside">
          <li>Seus dados são usados exclusivamente para autenticação, organização das suas listas e compartilhamento nos grupos privados que você escolher.</li>
          <li>Suas avaliações e comentários só ficam visíveis para você e para os membros ativos do grupo selecionado.</li>
          <li>Nenhuma credencial de API externa (TMDB/OMDb) é exposta no navegador.</li>
        </ul>
      </section>

      {/* Exclusão de conta */}
      <section className="rounded-2xl bg-[#1A1D24] border border-rose-500/30 p-6 space-y-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-rose-400">
            <Trash2 size={18} />
            <h2 className="text-lg font-semibold">Exclusão de conta</h2>
          </div>
          <p className="text-sm text-[#9CA3AF]">
            Esta ação é irreversível e remove permanentemente sua conta e todos os dados vinculados em cascata.
          </p>
        </div>

        {!confirmOpen ? (
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-400 font-semibold px-5 py-2.5 text-sm transition"
          >
            <Trash2 size={16} />
            Excluir minha conta
          </button>
        ) : (
          <div className="space-y-3 rounded-xl bg-[#111317] border border-rose-500/20 p-4">
            <p className="text-sm text-[#D1D5DB]">
              Para confirmar, digite <strong className="text-rose-400">EXCLUIR</strong> abaixo:
            </p>

            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="EXCLUIR"
              className="w-full max-w-xs rounded-lg bg-[#1A1D24] border border-[#2B303B] px-3 py-2 text-sm text-[#F9FAFB] placeholder:text-[#9CA3AF] focus:outline-none focus:border-rose-500 transition"
            />

            {deleteError && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                {deleteError}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={deleting || confirmText.trim().toUpperCase() !== 'EXCLUIR'}
                className="rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold px-4 py-2 text-sm transition disabled:opacity-40"
              >
                {deleting ? 'Excluindo...' : 'Confirmar exclusão definitiva'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmOpen(false);
                  setConfirmText('');
                  setDeleteError(null);
                }}
                disabled={deleting}
                className="rounded-lg bg-[#20242C] hover:bg-[#2B303B] border border-[#2B303B] text-[#D1D5DB] px-4 py-2 text-sm transition"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}