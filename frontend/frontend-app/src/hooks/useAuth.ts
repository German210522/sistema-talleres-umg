import { useMutation } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { useMemo } from 'react';
import { login, register, type AuthResponse, type LoginPayload, type RegisterPayload } from '../services/authService';

export type ApiErrorResponse = {
  message: string;
  details?: unknown;
};

export function useAuth() {
  const loginMutation = useMutation<AuthResponse, AxiosError<ApiErrorResponse>, LoginPayload>({
    mutationFn: login,
  });

  const registerMutation = useMutation<
    { message: string },
    AxiosError<ApiErrorResponse>,
    RegisterPayload
  >({
    mutationFn: register,
  });

  return useMemo(
    () => ({
      login: loginMutation.mutateAsync,
      register: registerMutation.mutateAsync,
      loginStatus: loginMutation.status,
      registerStatus: registerMutation.status,
      loginError: loginMutation.error,
      registerError: registerMutation.error,
      isLoggingIn: loginMutation.isPending,
      isRegistering: registerMutation.isPending,
      loginData: loginMutation.data,
      registerData: registerMutation.data,
      resetLogin: loginMutation.reset,
      resetRegister: registerMutation.reset,
    }),
    [
      loginMutation.mutateAsync,
      loginMutation.status,
      loginMutation.error,
      loginMutation.isPending,
      loginMutation.data,
      loginMutation.reset,
      registerMutation.mutateAsync,
      registerMutation.status,
      registerMutation.error,
      registerMutation.isPending,
      registerMutation.data,
      registerMutation.reset,
    ]
  );
}