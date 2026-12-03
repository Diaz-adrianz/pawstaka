import { apiClient } from '@/lib/axios/api.client';
import type { SignApiResponse, SignUpApiResponse } from '../types/auth.type';
import type { SignInValues, SignUpValues } from '../schemas/auth.schema';

const PRE = '/auth';

export const AuthApi = {
  signIn: (values: SignInValues) =>
    apiClient.post<SignApiResponse>(PRE + '/sign-in', values, {
      skipRefresh: true,
    }),
  signUp: (values: SignUpValues) =>
    apiClient.post<SignUpApiResponse>(PRE + '/sign-up', values, {
      skipRefresh: true,
    }),
  signOut: () => apiClient.post(PRE + '/sign-out'),
};
