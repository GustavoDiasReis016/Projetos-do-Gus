'use client';

import Link from 'next/link';

export function LegalFooter() {
  return (
    <footer className="mt-8 text-center text-xs text-white/55">
      <div>Conteúdo pode ser sensível • +18 recomendado</div>
      <div className="mt-2">
        <Link href="/rules" className="underline decoration-white/25 underline-offset-4">
          Regras de uso
        </Link>
      </div>
    </footer>
  );
}
