'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/common/Button';

const slides = [
  {
    title: 'Welcome to Nexora Chat',
    description: 'The future of real-time messaging is here. Connect with anyone, anywhere.',
    icon: '🚀',
  },
  {
    title: 'Secure & Private',
    description: 'End-to-end encryption ensures your conversations stay private and secure.',
    icon: '🔒',
  },
  {
    title: 'Rich Features',
    description: 'From voice calls to file sharing, experience a complete messaging platform.',
    icon: '✨',
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);

  const nextSlide = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      router.push('/login');
    }
  };

  const skip = () => {
    router.push('/login');
  };

  return (
    <div className="flex h-screen items-center justify-center bg-gradient-to-br from-background via-primary/5 to-accent/5 p-4">
      <div className="w-full max-w-md">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="glass rounded-2xl p-8 text-center"
          >
            <div className="text-6xl mb-6">{slides[currentSlide].icon}</div>
            <h2 className="text-2xl font-bold text-neon mb-3">
              {slides[currentSlide].title}
            </h2>
            <p className="text-muted-foreground">
              {slides[currentSlide].description}
            </p>

            <div className="flex justify-center gap-2 mt-8">
              {slides.map((_, index) => (
                <div
                  key={index}
                  className={`h-2 rounded-full transition-all ${
                    index === currentSlide
                      ? 'w-8 bg-primary'
                      : 'w-2 bg-primary/30'
                  }`}
                />
              ))}
            </div>

            <div className="flex gap-4 mt-8">
              {currentSlide < slides.length - 1 && (
                <Button
                  variant="ghost"
                  className="flex-1"
                  onClick={skip}
                >
                  Skip
                </Button>
              )}
              <Button
                className="flex-1"
                onClick={nextSlide}
              >
                {currentSlide === slides.length - 1 ? 'Get Started' : 'Next'}
              </Button>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}