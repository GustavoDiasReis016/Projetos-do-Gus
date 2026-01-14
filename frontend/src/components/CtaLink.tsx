'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LoadingDots } from './LoadingDots';
import { cn } from '@/lib/cn';

export function CtaLink({
  href,
  children,
  className
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  return (
    <button
      type="button"
      onClick={() => {
        if (loading) return;
        setLoading(true);
        router.push(href);
      }}
      className={cn('w-full text-left', className)}
      aria-busy={loading}
    >
      <span className="sr-only">Ir para {href}</span>
      <span className="block">{children}</span>
      {loading ? (
        <span className="mt-2 flex justify-center">
          <LoadingDots className="opacity-80" />
        </span>
      ) : null}
    </button>
  );
}
