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
import { PhoneInput } from '@/components/common/PhoneInput';
import { useAuth } from '@/hooks/useAuth';

const registerSchema = z.object({
  phoneNumber: z.string().min(10, 'Phone number is required'),
  username: z.string().min(3, 'Username must be at least 3 characters').max(30),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register: registerUser, isLoading } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterForm) => {
    try {
      await registerUser(data);
      router.push(`/verify-otp?phone=${encodeURIComponent(data.phoneNumber)}`);
    } catch (error: any) {
      toast.error(error?.message || 'Registration failed');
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
          Create Account
        </h1>
        <p className="text-muted-foreground mt-2">
          Join Nexora Chat today
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <PhoneInput
          value={phoneNumber}
          onChange={setPhoneNumber}
          error={errors.phoneNumber?.message}
          {...register('phoneNumber')}
        />

        <Input
          label="Username"
          placeholder="Choose a unique username"
          error={errors.username?.message}
          {...register('username')}
        />

        <Input
          label="First Name"
          placeholder="Your first name"
          error={errors.firstName?.message}
          {...register('firstName')}
        />

        <Input
          label="Last Name"
          placeholder="Your last name"
          error={errors.lastName?.message}
          {...register('lastName')}
        />

        <Button
          type="submit"
          className="w-full"
          isLoading={isLoading}
          disabled={isLoading}
        >
          Create Account
        </Button>

        <div className="text-center text-sm text-muted-foreground">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => router.push('/login')}
            className="text-primary hover:underline"
          >
            Sign in
          </button>
        </div>
      </form>
    </motion.div>
  );
}