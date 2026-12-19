'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [lgpdAccepted, setLgpdAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (isRegister && !lgpdAccepted) {
      setError('Você precisa aceitar os Termos de Uso e a Política de Privacidade (LGPD).');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
        });
        if (signUpError) throw signUpError;

        if (data.user) {
          // lgpd_consent_at é preenchido no banco via default now() (UTC)
          await supabase.from('profiles').insert({
            id: data.user.id,
            display_name: displayName.trim() || email.split('@')[0],
            lgpd_policy_version: '1.0',
          });
        }
        router.push('/dashboard');
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (signInError) throw new Error('E-mail ou senha inválidos.');
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao autenticar.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSocialLogin(provider: 'google' | 'facebook') {
    await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#111317] p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#1A1D24] border border-[#2B303B] p-8 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-[#F59E0B]">CineClube</h1>
          <p className="text-sm text-[#9CA3AF] mt-1">
            {isRegister ? 'Crie sua conta privada' : 'Entre para acessar seus grupos e listas'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <input
              type="text"
              placeholder="Nome de exibição"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={80}
              className="w-full rounded-lg bg-[#20242C] border border-[#2B303B] px-4 py-2.5 text-sm text-[#F9FAFB] focus:outline-none focus:border-[#F59E0B]"
            />
          )}
          <input
            type="email"
            required
            placeholder="E-mail"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg bg-[#20242C] border border-[#2B303B] px-4 py-2.5 text-sm text-[#F9FAFB] focus:outline-none focus:border-[#F59E0B]"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="Senha (mínimo 8 caracteres)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg bg-[#20242C] border border-[#2B303B] px-4 py-2.5 text-sm text-[#F9FAFB] focus:outline-none focus:border-[#F59E0B]"
          />

          {isRegister && (
            <label className="flex items-start gap-2 text-xs text-[#9CA3AF] cursor-pointer">
              <input
                type="checkbox"
                checked={lgpdAccepted}
                onChange={(e) => setLgpdAccepted(e.target.checked)}
                className="mt-0.5 accent-[#F59E0B]"
              />
              <span>
                Li e aceito os Termos de Uso e a Política de Privacidade (LGPD v1.0).
              </span>
            </label>
          )}

          {error && <p className="text-xs text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#F59E0B] hover:bg-[#FF9F1C] text-[#111317] font-semibold py-2.5 transition disabled:opacity-50"
          >
            {loading ? 'Aguarde...' : isRegister ? 'Cadastrar' : 'Entrar'}
          </button>
        </form>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#2B303B]">
          <button
            onClick={() => handleSocialLogin('google')}
            className="rounded-lg bg-white/10 hover:bg-white/15 py-2 text-sm text-[#F9FAFB] transition"
          >
            Google
          </button>
          <button
            onClick={() => handleSocialLogin('facebook')}
            className="rounded-lg bg-white/10 hover:bg-white/15 py-2 text-sm text-[#F9FAFB] transition"
          >
            Facebook
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsRegister((prev) => !prev)}
          className="w-full text-center text-xs text-[#9CA3AF] hover:text-[#F59E0B]"
        >
          {isRegister ? 'Já tem conta? Entrar' : 'Não tem conta? Cadastre-se'}
        </button>
      </div>
    </main>
  );
}
