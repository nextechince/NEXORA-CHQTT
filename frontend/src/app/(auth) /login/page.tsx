'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { Button } from '@/components/common/Button';
import { Input } from '@/components/common/Input';
import { useAuth } from '@/hooks/useAuth';
import { PhoneInput } from '@/components/common/PhoneInput';

const loginSchema = z.object({
  phoneNumber: z.string().min(10, 'Phone number is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const { sendOTP, isLoading } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      await sendOTP(data.phoneNumber);
      router.push(`/verify-otp?phone=${encodeURIComponent(data.phoneNumber)}`);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to send OTP');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-8"
    >
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-neon animate-glow-pulse">
          Welcome Back
        </h1>
        <p className="text-muted-foreground mt-2">
          Enter your phone number to continue
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <PhoneInput
          value={phoneNumber}
          onChange={setPhoneNumber}
          error={errors.phoneNumber?.message}
          {...register('phoneNumber')}
        />

        <Button
          type="submit"
          className="w-full"
          isLoading={isLoading}
          disabled={isLoading}
        >
          Send OTP
        </Button>

        <div className="text-center text-sm text-muted-foreground">
          By continuing, you agree to our{' '}
          <a href="/terms" className="text-primary hover:underline">
            Terms of Service
          </a>{' '}
          and{' '}
          <a href="/privacy" className="text-primary hover:underline">
            Privacy Policy
          </a>
        </div>
      </form>
    </motion.div>
  );
}