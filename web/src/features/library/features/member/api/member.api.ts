import { apiClient } from '@/lib/axios/api.client';
import type {
  ApiPaginatedResponse,
  ApiParams,
  ApiResponse,
} from '@/lib/axios/api.type';
import type { CreateData, Member, UpdateData } from '../types/member.type';

const PRE = '/library/members/';

export const MemberApi = {
  findMany: (params: ApiParams) =>
    apiClient.get<ApiPaginatedResponse<Member>>(PRE, { params }),
  findOne: (id: string) => apiClient.get<ApiResponse<Member>>(PRE + id),
  create: (data: CreateData) => apiClient.post<ApiResponse>(PRE, data),
  update: (id: string, data: UpdateData) =>
    apiClient.patch<ApiResponse>(PRE + id, data),
  archive: (id: string) => apiClient.patch<ApiResponse>(PRE + id + '/archive'),
  restore: (id: string) => apiClient.patch<ApiResponse>(PRE + id + '/restore'),
  delete: (id: string) => apiClient.delete<ApiResponse>(PRE + id),
};
