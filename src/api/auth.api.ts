import { apiClient } from "./client";
import { API } from "../constants/api";
import type { ApiResponse } from "../types/api.types";
import type { ForgotPasswordInput, ResetPasswordInput } from "../schemas/auth.schemas";
import type {
  LoginRequest,
  LoginResponse,
  RefreshResponse,
  SignupRequest,
  SignupResponse,
  SignupOrganizationRequest,
  SignupOrganizationResponse,
  MeResponse,
} from "../types/auth.types";

export async function login(input: LoginRequest): Promise<LoginResponse> {
  const response = await apiClient.post<ApiResponse<LoginResponse>>(API.AUTH.LOGIN, input);
  return response.data.data;
}

export async function sendRegistrationOtp(email: string, name?: string): Promise<void> {
  await apiClient.post(API.AUTH.REGISTER_OTP, { email, name });
}

export async function signup(input: SignupRequest): Promise<SignupResponse> {
  const formData = new FormData();
  formData.append("pgName", input.pgName);
  formData.append("pgAddress", input.pgAddress);
  if (input.latitude !== undefined) formData.append("latitude", String(input.latitude));
  if (input.longitude !== undefined) formData.append("longitude", String(input.longitude));
  if (input.gateOpeningTime) formData.append("gateOpeningTime", input.gateOpeningTime);
  if (input.gateClosingTime) formData.append("gateClosingTime", input.gateClosingTime);
  formData.append("ownerName", input.ownerName);
  formData.append("ownerEmail", input.ownerEmail);
  formData.append("ownerPhone", input.ownerPhone);
  formData.append("password", input.password);
  formData.append("ownerLivesInPG", String(input.ownerLivesInPG));
  if (input.planCode) formData.append("planCode", input.planCode);
  formData.append("otp", input.otp);

  if (input.tenantPhoto) {
    formData.append("tenantPhoto", {
      uri: input.tenantPhoto.uri,
      name: input.tenantPhoto.name,
      type: input.tenantPhoto.type,
    } as unknown as Blob);
  }

  const response = await apiClient.post<ApiResponse<SignupResponse>>(API.AUTH.SIGNUP, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return response.data.data;
}

export async function signupOrganization(
  input: SignupOrganizationRequest,
): Promise<SignupOrganizationResponse> {
  const formData = new FormData();
  formData.append("orgName", input.orgName);
  formData.append("firstPgName", input.firstPgName);
  formData.append("firstPgAddress", input.firstPgAddress);
  if (input.latitude !== undefined) formData.append("latitude", String(input.latitude));
  if (input.longitude !== undefined) formData.append("longitude", String(input.longitude));
  if (input.gateOpeningTime) formData.append("gateOpeningTime", input.gateOpeningTime);
  if (input.gateClosingTime) formData.append("gateClosingTime", input.gateClosingTime);
  formData.append("ownerName", input.ownerName);
  formData.append("ownerEmail", input.ownerEmail);
  formData.append("ownerPhone", input.ownerPhone);
  formData.append("password", input.password);
  formData.append("ownerLivesInPG", String(input.ownerLivesInPG ?? false));
  if (input.planCode) formData.append("planCode", input.planCode);
  formData.append("otp", input.otp);

  if (input.tenantPhoto) {
    formData.append("tenantPhoto", {
      uri: input.tenantPhoto.uri,
      name: input.tenantPhoto.name,
      type: input.tenantPhoto.type,
    } as unknown as Blob);
  }

  const response = await apiClient.post<ApiResponse<SignupOrganizationResponse>>(
    API.AUTH.SIGNUP_ORGANIZATION,
    formData,
    {
      headers: { "Content-Type": "multipart/form-data" },
    },
  );

  return response.data.data;
}

export async function refreshSession(refreshToken: string): Promise<RefreshResponse> {
  const response = await apiClient.post<ApiResponse<RefreshResponse>>(API.AUTH.REFRESH, { refreshToken });
  return response.data.data;
}

export async function logout(refreshToken: string): Promise<void> {
  await apiClient.post(API.AUTH.LOGOUT, { refreshToken });
}

export async function getMe(): Promise<MeResponse> {
  const response = await apiClient.get<ApiResponse<MeResponse>>(API.AUTH.ME);
  return response.data.data;
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<void> {
  await apiClient.post(API.AUTH.FORGOT_PASSWORD, input);
}

export async function resetPassword(input: ResetPasswordInput): Promise<void> {
  await apiClient.post(API.AUTH.RESET_PASSWORD, {
    token: input.token,
    newPassword: input.newPassword,
  });
}
