import Link from 'next/link';

export function Cabecera({ titulo, children }: { titulo: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-1">
      <p><Link href="/hoy" className="inline-flex min-h-11 items-center text-primario underline">Volver al plan de hoy</Link></p>
      <h1 className="text-2xl font-bold">{titulo}</h1>
      {children}
    </header>
  );
}
