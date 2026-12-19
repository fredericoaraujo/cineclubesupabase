'use client';

import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

interface LogoutButtonProps {
  variant?: 'sidebar' | 'compact';
  className?: string;
}

export function LogoutButton({
  variant = 'compact',
  className = '',
}: LogoutButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      // Fallback para limpar cookies de sessão no servidor, caso exista app/logout/route.ts
      await fetch('/logout', { method: 'POST' }).catch(() => null);
    } finally {
      window.location.href = '/login';
    }
  }

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#9CA3AF] hover:text-rose-400 hover:bg-rose-500/10 transition disabled:opacity-50 ${className}`}
      >
        <LogOut size={18} />
        <span>{loading ? 'Saindo...' : 'Sair'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      title="Sair da conta"
      className={`inline-flex items-center gap-1.5 rounded-lg border border-[#2B303B] bg-[#1A1D24] hover:border-rose-500/40 hover:text-rose-400 px-3 py-1.5 text-xs font-medium text-[#D1D5DB] transition disabled:opacity-50 ${className}`}
    >
      <LogOut size={14} />
      <span>{loading ? 'Saindo...' : 'Sair'}</span>
    </button>
  );
}