export type ApiErrorCode =
  | 'INVALID_INPUT'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'GITHUB_NOT_FOUND'
  | 'GITHUB_RATE_LIMIT'
  | 'GITHUB_UNAVAILABLE'
  | 'RESUME_EXTRACTION_FAILED'
  | 'GRAPH_INVALID'
  | 'LLM_TIMEOUT'
  | 'LLM_INVALID_OUTPUT'
  | 'PERSISTENCE_UNAVAILABLE'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface ApiSuccess<T> {
  data: T;
  meta: {
    requestId: string;
    engineVersion?: string;
    taxonomyVersion?: string;
    persistenceMode?: 'supabase' | 'local_server_memory';
  };
  error: null;
}

export interface ApiFailure {
  data: null;
  meta: {
    requestId: string;
  };
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
