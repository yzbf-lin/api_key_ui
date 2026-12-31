import type { PaginationResult } from '#/types';

import { requestClient } from '#/api/request';

export type ApiKeyId = number | string;
export type ApiKeyScopeMode = 'all' | 'custom';

export interface ApiScopeRule {
  method: string;
  path: string;
}

export interface McpScopeRule {
  target: string;
  all_tools: boolean;
  tools: string[];
}

export interface ApiKeyParams {
  name?: string;
  status?: number;
  page?: number;
  size?: number;
}

export interface ApiKeyResult {
  id: ApiKeyId;
  user_id: ApiKeyId;
  name: string;
  key: string;
  status: number;
  remark?: null | string;
  expire_time?: null | string;
  scope_mode: ApiKeyScopeMode;
  api_scope?: ApiScopeRule[] | null;
  mcp_scope?: McpScopeRule[] | null;
  last_used_time?: null | string;
  call_count?: number;
  created_time: string;
  updated_time?: null | string;
}

export interface CreateApiKeyParams {
  name: string;
  status: number;
  remark?: string;
  expire_time?: null | string;
  scope_mode: ApiKeyScopeMode;
  api_scope?: ApiScopeRule[] | null;
  mcp_scope?: McpScopeRule[] | null;
}

export type UpdateApiKeyParams = CreateApiKeyParams;

export interface ApiEndpointOption {
  method: string;
  path: string;
  tag: string;
  summary: string;
}

export interface McpToolOption {
  name: string;
  description: string;
}

export interface McpServerOption {
  target: string;
  label: string;
  endpoint: string;
  enabled: boolean;
  tools: McpToolOption[];
}

export interface ApiKeyScopeOptions {
  apis: ApiEndpointOption[];
  internal_mcps: McpServerOption[];
}

export interface ApiKeyLogResult {
  id: ApiKeyId;
  api_key_id: ApiKeyId;
  key_name: string;
  user_id: ApiKeyId;
  category: 'api' | 'internal_mcp';
  method: string;
  path: string;
  tool_name?: null | string;
  status_code: number;
  status: number;
  msg?: null | string;
  cost_time: number;
  ip?: null | string;
  user_agent?: null | string;
  created_time: string;
}

export interface ApiKeyLogParams {
  page?: number;
  size?: number;
  api_key_id?: ApiKeyId;
  category?: ApiKeyLogResult['category'];
  status?: number;
  keyword?: string;
}

export async function getApiKeyListApi(params: ApiKeyParams) {
  return await requestClient.get<PaginationResult<ApiKeyResult>>(
    '/api/v1/sys/api-keys',
    { params },
  );
}

export async function getApiKeyDetailApi(pk: ApiKeyId) {
  return requestClient.get<ApiKeyResult>(`/api/v1/sys/api-keys/${pk}`);
}

export async function getApiKeyScopeOptionsApi() {
  return requestClient.get<ApiKeyScopeOptions>(
    '/api/v1/sys/api-keys/scope-options',
  );
}

export async function getApiKeyLogListApi(params: ApiKeyLogParams) {
  return await requestClient.get<PaginationResult<ApiKeyLogResult>>(
    '/api/v1/sys/api-keys/logs',
    { params },
  );
}

export async function createApiKeyApi(data: CreateApiKeyParams) {
  return requestClient.post<ApiKeyResult>('/api/v1/sys/api-keys', data);
}

export async function updateApiKeyApi(pk: ApiKeyId, data: UpdateApiKeyParams) {
  return requestClient.put(`/api/v1/sys/api-keys/${pk}`, data);
}

export async function updateApiKeyStatusApi(pk: ApiKeyId) {
  return requestClient.put(`/api/v1/sys/api-keys/${pk}/status`);
}

export async function deleteApiKeyApi(pks: ApiKeyId[]) {
  return requestClient.delete('/api/v1/sys/api-keys', {
    data: { pks },
  });
}
