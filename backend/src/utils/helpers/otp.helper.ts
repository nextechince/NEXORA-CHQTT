import otpGenerator from 'otp-generator';
import { env } from '../../config/env';

export const generateOTP = (): string => {
  return otpGenerator.generate(env.otpLength, {
    digits: true,
    upperCaseAlphabets: false,
    lowerCaseAlphabets: false,
    specialChars: false,
  });
};

export const isOTPValid = (otp: string, storedOTP: string): boolean => {
  return otp === storedOTP;
};

export const getOTPExpiry = (): Date => {
  return new Date(Date.now() + env.otpExpiry * 1000);
};