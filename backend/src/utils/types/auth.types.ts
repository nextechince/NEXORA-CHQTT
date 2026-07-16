export interface RegisterRequest {
  phoneNumber: string;
  username?: string;
  firstName?: string;
  lastName?: string;
}

export interface VerifyOTPRequest {
  phoneNumber: string;
  otp: string;
}

export interface LoginRequest {
  phoneNumber: string;
  otp: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    phoneNumber: string;
    username?: string;
    displayName?: string;
    profilePhoto?: string;
  };
}