import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Home, Compass, Users, Bookmark, CheckCircle2, Heart, Shield, Settings } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { UserAvatar } from '@/components/UserAvatar';
import { LogoutButton } from '@/components/LogoutButton';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name, avatar_url')
    .eq('id', user.id)
    .single();

  const displayName = profile?.display_name || user.email || 'Usuário';

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[240px_1fr_300px] bg-[#111317] text-[#F9FAFB]">
      {/* Sidebar Esquerda */}
      <aside className="bg-[#1A1D24] border-r border-[#2B303B] p-5 flex flex-col gap-6">
        <Link href="/dashboard" className="text-xl font-bold tracking-wide text-[#F59E0B]">
          CineClube
        </Link>

        <nav className="space-y-1 text-sm text-[#9CA3AF]">
          <p className="text-[11px] uppercase tracking-wider px-3 pb-1 text-[#9CA3AF]/60">Menu</p>
          <Link href="/dashboard" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#20242C] hover:text-[#F9FAFB]">
            <Home size={18} /> Início
          </Link>
          <Link href="/descobrir" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#20242C] hover:text-[#F9FAFB]">
            <Compass size={18} /> Descobrir
          </Link>
          <Link href="/grupos" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#20242C] hover:text-[#F9FAFB]">
            <Users size={18} /> Grupos
          </Link>

          <p className="text-[11px] uppercase tracking-wider px-3 pt-4 pb-1 text-[#9CA3AF]/60">Biblioteca</p>
          <Link href="/quero-ver" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#20242C] hover:text-[#F9FAFB]">
            <Bookmark size={18} /> Quero ver
          </Link>
          <Link href="/assistidos" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#20242C] hover:text-[#F9FAFB]">
            <CheckCircle2 size={18} /> Assistidos
          </Link>
          <Link href="/amei" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#20242C] hover:text-[#F9FAFB]">
            <Heart size={18} /> Amei
          </Link>

          <p className="text-[11px] uppercase tracking-wider px-3 pt-4 pb-1 text-[#9CA3AF]/60">Geral</p>
          <Link href="/privacidade" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#20242C] hover:text-[#F9FAFB]">
            <Shield size={18} /> Privacidade / LGPD
          </Link>
          <Link href="/configuracoes" className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[#20242C] hover:text-[#F9FAFB]">
            <Settings size={18} /> Segurança (2FA)
          </Link>
        </nav>
      </aside>

      {/* Área Central */}
      <main className="p-6 overflow-y-auto">{children}</main>

      {/* Painel Direito */}
      <aside className="hidden lg:flex flex-col gap-6 bg-[#1A1D24] border-l border-[#2B303B] p-5">
        <div className="flex items-center justify-end gap-3">
          <span className="text-sm text-[#9CA3AF] truncate">{displayName}</span>
          <UserAvatar src={profile?.avatar_url} name={displayName} size="sm" />
          <LogoutButton variant="compact" />
        </div>
        <div className="rounded-xl bg-[#20242C] border border-[#2B303B] p-4 text-sm text-[#9CA3AF]">
          <p className="font-semibold text-[#F9FAFB] mb-1">Continuar assistindo</p>
          <p className="text-xs">Suas séries em andamento aparecerão aqui na Fatia 4.</p>
        </div>
        <div className="rounded-xl bg-[#20242C] border border-[#2B303B] p-4 text-sm text-[#9CA3AF]">
          <p className="font-semibold text-[#F9FAFB] mb-1">Último que assistiu</p>
          <p className="text-xs">Seu histórico recente aparecerá aqui na Fatia 4.</p>
        </div>
      </aside>
    </div>
  );
}