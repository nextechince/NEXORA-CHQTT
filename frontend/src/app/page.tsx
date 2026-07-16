'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';

export default function HomePage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (!isLoading) {
      if (user) {
        router.push('/chats');
      } else {
        router.push('/splash');
      }
    }
  }, [user, isLoading, router]);

  return (
    <div className="flex h-screen items-center justify-center">
      <div className="text-center">
        <div className="text-4xl font-bold text-neon animate-glow-pulse">
          NEXORA CHAT
        </div>
        <div className="mt-4 text-muted-foreground">Loading...</div>
      </div>
    </div>
  );
}