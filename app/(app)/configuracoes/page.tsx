'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Settings, ShieldCheck, ShieldAlert, KeyRound } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface TotpFactor {
  id: string;
  status: string;
  friendly_name?: string;
}

export default function SettingsPage() {
  const supabase = createClient();

  const [email, setEmail] = useState<string | null>(null);
  const [factors, setFactors] = useState<TotpFactor[]>([]);
  const [loading, setLoading] = useState(true);

  const [enrolling, setEnrolling] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [pendingFactorId, setPendingFactorId] = useState<string | null>(null);
  const [code, setCode] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function loadAccount() {
    setLoading(true);
    setError(null);

    try {
      const { data: userData } = await supabase.auth.getUser();
      setEmail(userData.user?.email ?? null);

      const { data: mfaData, error: mfaError } = await supabase.auth.mfa.listFactors();
      if (mfaError) throw mfaError;

      const verified = (mfaData?.totp ?? []).filter((f) => f.status === 'verified');
      setFactors(verified);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar configurações.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAccount();
  }, []);

  async function handleStartEnroll() {
    setEnrolling(true);
    setError(null);
    setSuccess(null);

    try {
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'CineClube Authenticator',
      });
      if (enrollError) throw enrollError;

      setPendingFactorId(data.id);
      setQrCode(data.totp.qr_code);
      setSecret(data.totp.secret);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível iniciar o 2FA.');
    } finally {
      setEnrolling(false);
    }
  }

  async function handleVerifyEnroll(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingFactorId || code.trim().length < 6) return;

    setEnrolling(true);
    setError(null);
    setSuccess(null);

    try {
      const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
        factorId: pendingFactorId,
        code: code.trim(),
      });
      if (verifyError) throw verifyError;

      setQrCode(null);
      setSecret(null);
      setPendingFactorId(null);
      setCode('');
      setSuccess('Autenticação em duas etapas (2FA) ativada com sucesso.');
      await loadAccount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código inválido. Tente novamente.');
    } finally {
      setEnrolling(false);
    }
  }

  async function handleDisable(factorId: string) {
    setError(null);
    setSuccess(null);

    try {
      const { error: unenrollError } = await supabase.auth.mfa.unenroll({ factorId });
      if (unenrollError) throw unenrollError;

      setSuccess('2FA desativado com sucesso.');
      await loadAccount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao desativar 2FA.');
    }
  }

  const hasVerified2FA = factors.length > 0;

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center gap-3">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F59E0B]/15 text-[#F59E0B]">
          <Settings size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-[#F9FAFB]">Configurações e Segurança</h1>
          <p className="text-sm text-[#9CA3AF]">
            Gerencie sua conta e a autenticação em duas etapas (2FA)
          </p>
        </div>
      </div>

      {/* Dados da conta */}
      <section className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-6 space-y-2">
        <h2 className="text-lg font-semibold text-[#F9FAFB]">Conta</h2>
        <p className="text-sm text-[#9CA3AF]">
          E-mail conectado:{' '}
          <span className="text-[#F9FAFB] font-medium">
            {loading ? 'Carregando...' : email ?? 'Não identificado'}
          </span>
        </p>
        <p className="text-xs text-[#9CA3AF]">
          Para exportar ou excluir seus dados, acesse{' '}
          <Link href="/privacidade" className="text-[#F59E0B] hover:underline">
            Privacidade / LGPD
          </Link>
          .
        </p>
      </section>

      {/* Segurança / 2FA */}
      <section className="rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {hasVerified2FA ? (
              <ShieldCheck size={20} className="text-emerald-400" />
            ) : (
              <ShieldAlert size={20} className="text-[#F59E0B]" />
            )}
            <h2 className="text-lg font-semibold text-[#F9FAFB]">
              Autenticação em duas etapas (2FA)
            </h2>
          </div>

          <span
            className={`text-xs font-medium px-2.5 py-1 rounded-full ${
              hasVerified2FA
                ? 'bg-emerald-500/15 text-emerald-400'
                : 'bg-[#F59E0B]/15 text-[#F59E0B]'
            }`}
          >
            {hasVerified2FA ? 'Ativo' : 'Inativo'}
          </span>
        </div>

        <p className="text-sm text-[#9CA3AF]">
          Adicione uma camada extra de proteção exigindo um código temporário do seu aplicativo autenticador ao fazer login.
        </p>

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

        {hasVerified2FA ? (
          <div className="space-y-3">
            {factors.map((f) => (
              <div
                key={f.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#111317] border border-[#2B303B] px-4 py-3"
              >
                <div className="flex items-center gap-2.5">
                  <KeyRound size={16} className="text-emerald-400" />
                  <span className="text-sm text-[#F9FAFB]">
                    {f.friendly_name || 'Aplicativo autenticador (TOTP)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDisable(f.id)}
                  className="text-xs font-medium text-rose-400 hover:text-rose-300 transition"
                >
                  Desativar
                </button>
              </div>
            ))}
          </div>
        ) : qrCode ? (
          <form onSubmit={handleVerifyEnroll} className="space-y-4 rounded-xl bg-[#111317] border border-[#2B303B] p-4">
            <p className="text-sm text-[#D1D5DB]">
              1. Escaneie o QR Code abaixo no seu aplicativo autenticador:
            </p>
            <div className="bg-white p-3 rounded-xl inline-block">
              <img src={qrCode} alt="QR Code 2FA" className="w-44 h-44" />
            </div>

            {secret && (
              <p className="text-xs text-[#9CA3AF] break-all">
                Chave manual: <code className="text-[#F9FAFB]">{secret}</code>
              </p>
            )}

            <div className="space-y-2">
              <p className="text-sm text-[#D1D5DB]">
                2. Digite o código de 6 dígitos gerado pelo app:
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="w-36 rounded-lg bg-[#1A1D24] border border-[#2B303B] px-3 py-2 text-center tracking-widest text-sm text-[#F9FAFB] focus:outline-none focus:border-[#F59E0B]"
                />
                <button
                  type="submit"
                  disabled={enrolling || code.length !== 6}
                  className="rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-4 py-2 text-sm transition disabled:opacity-50"
                >
                  {enrolling ? 'Verificando...' : 'Confirmar ativação'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQrCode(null);
                    setSecret(null);
                    setPendingFactorId(null);
                    setCode('');
                  }}
                  className="rounded-lg bg-[#20242C] hover:bg-[#2B303B] border border-[#2B303B] text-[#D1D5DB] px-4 py-2 text-sm transition"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={handleStartEnroll}
            disabled={enrolling || loading}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold px-5 py-2.5 text-sm transition disabled:opacity-50"
          >
            <ShieldCheck size={16} />
            {enrolling ? 'Preparando...' : 'Ativar 2FA'}
          </button>
        )}
      </section>
    </div>
  );
}