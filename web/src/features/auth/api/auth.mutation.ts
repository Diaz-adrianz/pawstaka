import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AuthApi } from './auth.api';
import { queryKeys } from './auth.query';

export function useSignIn() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: AuthApi.signIn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.all });
    },
  });
}

export function useSignUp({ onSuccess }: { onSuccess?: () => void } = {}) {
  return useMutation({
    mutationFn: AuthApi.signUp,
    onSuccess: () => {
      onSuccess?.();
    },
  });
}

export function useSignOut({
  silent,
  onSettled,
}: { silent?: boolean; onSettled?: () => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: AuthApi.signOut,
    meta: { silent },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.all });
    },
    onSettled: () => {
      onSettled?.();
    },
  });
}
