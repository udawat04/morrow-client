export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  code?: string;
  data: T;
}

export interface ApiErrorBody {
  success?: boolean;
  message?: string;
  code?: string;
  errors?: Record<string, string[]>;
}
