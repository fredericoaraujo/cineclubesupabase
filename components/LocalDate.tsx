'use client';

export function LocalDate({ utcDate, withTime = false }: { utcDate: string | null; withTime?: boolean }) {
  if (!utcDate) return null;

  const formatted = new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    ...(withTime ? { timeStyle: 'short' } : {}),
  }).format(new Date(utcDate));

  return <span>{formatted}</span>;
}
