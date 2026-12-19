interface UserAvatarProps {
  src?: string | null;
  name?: string | null;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
};

export function UserAvatar({ src, name, size = 'md' }: UserAvatarProps) {
  const initials = (name || 'U')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (src) {
    return (
      <img
        src={src}
        alt={name || 'Avatar do usuário'}
        className={`${SIZE_MAP[size]} rounded-full object-cover border border-[#2B303B]`}
      />
    );
  }

  return (
    <div
      className={`${SIZE_MAP[size]} rounded-full bg-[#20242C] border border-[#2B303B] text-[#F59E0B] font-semibold flex items-center justify-center`}
      aria-label={name || 'Avatar padrão'}
    >
      {initials}
    </div>
  );
}
