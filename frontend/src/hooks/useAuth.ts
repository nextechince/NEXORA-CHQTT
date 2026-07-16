import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '@/store';
import { 
  setUser, 
  setLoading, 
  setError, 
  logout as logoutAction,
  updateUser
} from '@/store/slices/authSlice';
import { authApi } from '@/services/api/authApi';
import { useSocket } from './useSocket';
import toast from 'react-hot-toast';

export function useAuth() {
  const dispatch = useDispatch();
  const { socket } = useSocket();
  const { user, isLoading, error } = useSelector((state: RootState) => state.auth);

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        try {
          dispatch(setLoading(true));
          const userData = await authApi.getProfile();
          dispatch(setUser(userData));
        } catch (error) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
        } finally {
          dispatch(setLoading(false));
        }
      } else {
        dispatch(setLoading(false));
      }
    };

    initAuth();
  }, [dispatch]);

  const sendOTP = async (phoneNumber: string) => {
    try {
      dispatch(setLoading(true));
      await authApi.sendOTP(phoneNumber);
      return true;
    } catch (error: any) {
      dispatch(setError(error.message));
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

  const verifyOTP = async (phoneNumber: string, otp: string) => {
    try {
      dispatch(setLoading(true));
      const response = await authApi.verifyOTP(phoneNumber, otp);
      const { accessToken, refreshToken, user } = response;
      
      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('refreshToken', refreshToken);
      
      dispatch(setUser(user));
      
      // Initialize socket connection
      if (socket) {
        socket.auth = { token: accessToken };
        socket.connect();
      }
      
      toast.success('Welcome to Nexora Chat!');
      return user;
    } catch (error: any) {
      dispatch(setError(error.message));
      toast.error(error.message || 'Verification failed');
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

  const register = async (data: { phoneNumber: string; username: string; firstName?: string; lastName?: string }) => {
    try {
      dispatch(setLoading(true));
      await authApi.register(data);
      toast.success('Registration successful! Please verify your OTP.');
      return true;
    } catch (error: any) {
      dispatch(setError(error.message));
      toast.error(error.message || 'Registration failed');
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

  const logout = async () => {
    try {
      const refreshToken = localStorage.getItem('refreshToken');
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      dispatch(logoutAction());
      if (socket) {
        socket.disconnect();
      }
      toast.success('Logged out successfully');
    }
  };

  const updateProfile = async (data: any) => {
    try {
      dispatch(setLoading(true));
      const updated = await authApi.updateProfile(data);
      dispatch(updateUser(updated));
      toast.success('Profile updated successfully');
      return updated;
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile');
      throw error;
    } finally {
      dispatch(setLoading(false));
    }
  };

  return {
    user,
    isLoading,
    error,
    sendOTP,
    verifyOTP,
    register,
    logout,
    updateProfile,
    isAuthenticated: !!user,
  };
}