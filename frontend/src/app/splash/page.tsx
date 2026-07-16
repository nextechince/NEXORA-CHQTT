'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { useAuth } from '@/hooks/useAuth';

export default function SplashPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + 2;
      });
    }, 50);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (progress === 100) {
      setTimeout(() => {
        if (user) {
          router.push('/chats');
        } else {
          router.push('/onboarding');
        }
      }, 500);
    }
  }, [progress, router, user]);

  return (
    <div className="flex h-screen items-center justify-center bg-gradient-to-br from-background via-primary/5 to-accent/5">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center"
      >
        <div className="relative">
          <motion.div
            className="text-6xl font-bold text-neon animate-glow-pulse"
            animate={{ 
              scale: [1, 1.05, 1],
            }}
            transition={{ 
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            NEXORA
          </motion.div>
          <div className="text-2xl font-semibold text-accent mt-2 animate-glow-pulse">
            CHAT
          </div>
        </div>

        <div className="mt-12 w-64 mx-auto">
          <div className="relative h-1 bg-primary/20 rounded-full overflow-hidden">
            <motion.div
              className="absolute inset-0 bg-gradient-to-r from-primary to-accent"
              style={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
          <div className="mt-2 text-sm text-muted-foreground">
            {progress}%
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: progress >= 100 ? 1 : 0 }}
          className="mt-8 text-sm text-muted-foreground"
        >
          Loading your experience...
        </motion.div>
      </motion.div>
    </div>
  );
}