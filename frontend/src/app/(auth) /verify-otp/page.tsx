'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/hooks/useAuth';

export default function VerifyOTPPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const phoneNumber = searchParams.get('phone') || '';
  const { verifyOTP, isLoading } = useAuth();
  
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (timer > 0) {
      const interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(interval);
    } else {
      setCanResend(true);
    }
  }, [timer]);

  const handleChange = (index: number, value: string) => {
    if (value.length > 1) return;
    
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const paste = e.clipboardData.getData('text');
    if (!/^\d{6}$/.test(paste)) return;
    
    const digits = paste.split('');
    setOtp(digits);
    inputRefs.current[5]?.focus();
  };

  const handleSubmit = async () => {
    const otpString = otp.join('');
    if (otpString.length !== 6) {
      toast.error('Please enter all 6 digits');
      return;
    }

    try {
      await verifyOTP(phoneNumber, otpString);
      router.push('/chats');
    } catch (error: any) {
      toast.error(error?.message || 'Invalid OTP');
    }
  };

  const handleResend = async () => {
    try {
      await sendOTP(phoneNumber);
      setTimer(60);
      setCanResend(false);
      toast.success('OTP resent successfully');
    } catch (error: any) {
      toast.error(error?.message || 'Failed to resend OTP');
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
          Verify OTP
        </h1>
        <p className="text-muted-foreground mt-2">
          Enter the 6-digit code sent to{' '}
          <span className="text-primary font-medium">{phoneNumber}</span>
        </p>
      </div>

      <div className="space-y-8">
        <div className="flex justify-center gap-3">
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(el) => (inputRefs.current[index] = el)}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={index === 0 ? handlePaste : undefined}
              className="w-12 h-14 text-center text-2xl font-bold bg-background/50 border-2 border-border rounded-xl focus:border-primary focus:ring-2 focus:ring-primary/30 transition-all outline-none"
              autoFocus={index === 0}
            />
          ))}
        </div>

        <Button
          className="w-full"
          onClick={handleSubmit}
          isLoading={isLoading}
          disabled={isLoading}
        >
          Verify
        </Button>

        <div className="text-center">
          {canResend ? (
            <button
              onClick={handleResend}
              className="text-primary hover:underline transition-colors"
            >
              Resend OTP
            </button>
          ) : (
            <span className="text-muted-foreground">
              Resend in {timer}s
            </span>
          )}
        </div>

        <button
          onClick={() => router.push('/login')}
          className="w-full text-center text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          ← Back to login
        </button>
      </div>
    </motion.div>
  );
}