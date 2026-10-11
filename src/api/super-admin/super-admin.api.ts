import { apiClient } from "../client";
import { API } from "../../constants/api";
import type { ApiResponse } from "../../types/api.types";

export interface SuperAdminDashboardMetrics {
  metrics: {
    totalOrganizations: number;
    totalSinglePgs: number;
    totalOrganizationPgs: number;
    totalPgs: number;
    activePgs: number;
    suspendedPgs: number;
    deactivatedPgs: number;
    totalMembers: number;
    totalRooms: number;
    totalUsers: number;
    totalManagers: number;
    activeSubscriptions: number;
    trialSubscriptions: number;
    expiredSubscriptions: number;
    pendingDeletionRequests: number;
  };
  planDistribution: Array<{ planName: string; count: number }>;
  recentRegistrations: Array<{
    id: string;
    name: string;
    ownerName: string;
    ownerEmail: string;
    ownerPhone: string;
    status: string;
    type: string;
    createdAt: string;
  }>;
  recentAuditLogs: Array<{
    id: string;
    actorName: string;
    actorRole: string;
    action: string;
    entityType: string;
    description: string;
    createdAt: string;
  }>;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// 1. Dashboard
export async function getSuperAdminDashboard(): Promise<SuperAdminDashboardMetrics> {
  const res = await apiClient.get<ApiResponse<SuperAdminDashboardMetrics>>(
    API.SUPER_ADMIN.DASHBOARD,
  );
  return res.data.data;
}

// 2. Organizations
export async function getSuperAdminOrganizations(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}): Promise<{ data: any[]; pagination: Pagination }> {
  const res = await apiClient.get(API.SUPER_ADMIN.ORGANIZATIONS, { params });
  return res.data;
}

export async function getSuperAdminOrganizationById(id: string): Promise<any> {
  const res = await apiClient.get(API.SUPER_ADMIN.ORGANIZATION_BY_ID(id));
  return res.data.data;
}

export async function updateSuperAdminOrganizationStatus(
  id: string,
  status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED",
): Promise<any> {
  const res = await apiClient.patch(API.SUPER_ADMIN.ORGANIZATION_STATUS(id), { status });
  return res.data.data;
}

// 3. Tenants / PGs
export async function getSuperAdminTenants(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  organizationId?: string;
}): Promise<{ data: any[]; pagination: Pagination }> {
  const res = await apiClient.get(API.SUPER_ADMIN.TENANTS, { params });
  return res.data;
}

export async function getSuperAdminTenantById(id: string): Promise<any> {
  const res = await apiClient.get(API.SUPER_ADMIN.TENANT_BY_ID(id));
  return res.data.data;
}

export async function updateSuperAdminTenantStatus(
  id: string,
  status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED",
): Promise<any> {
  const res = await apiClient.patch(API.SUPER_ADMIN.TENANT_STATUS(id), { status });
  return res.data.data;
}

// 4. Users
export async function getSuperAdminUsers(params?: {
  page?: number;
  limit?: number;
  search?: string;
  role?: string;
  status?: string;
  organizationId?: string;
}): Promise<{ data: any[]; pagination: Pagination }> {
  const res = await apiClient.get(API.SUPER_ADMIN.USERS, { params });
  return res.data;
}

export async function updateSuperAdminUserStatus(
  id: string,
  status: "ACTIVE" | "SUSPENDED",
): Promise<any> {
  const res = await apiClient.patch(API.SUPER_ADMIN.USER_STATUS(id), { status });
  return res.data.data;
}

// 5. Plans
export async function getSuperAdminPlans(): Promise<any[]> {
  const res = await apiClient.get(API.SUPER_ADMIN.PLANS);
  return res.data.data;
}

export async function createSuperAdminPlan(input: any): Promise<any> {
  const res = await apiClient.post(API.SUPER_ADMIN.PLANS, input);
  return res.data.data;
}

export async function updateSuperAdminPlan(id: string, input: any): Promise<any> {
  const res = await apiClient.patch(API.SUPER_ADMIN.PLAN_BY_ID(id), input);
  return res.data.data;
}

export async function updateSuperAdminPlanStatus(id: string, isActive: boolean): Promise<any> {
  const res = await apiClient.patch(API.SUPER_ADMIN.PLAN_STATUS(id), { isActive });
  return res.data.data;
}

// 6. Subscriptions
export async function getSuperAdminSubscriptions(params?: {
  page?: number;
  limit?: number;
  status?: string;
  planType?: string;
  search?: string;
}): Promise<{ data: any[]; pagination: Pagination }> {
  const res = await apiClient.get(API.SUPER_ADMIN.SUBSCRIPTIONS, { params });
  return res.data;
}

export async function updateSuperAdminSubscriptionOverride(
  id: string,
  input: any,
): Promise<any> {
  const res = await apiClient.patch(API.SUPER_ADMIN.SUBSCRIPTION_OVERRIDE(id), input);
  return res.data.data;
}

export async function approveSuperAdminSubscription(id: string): Promise<any> {
  const res = await apiClient.post(API.SUPER_ADMIN.SUBSCRIPTION_APPROVE(id));
  return res.data.data;
}

export async function rejectSuperAdminSubscription(
  id: string,
  rejectionReason: string,
): Promise<any> {
  const res = await apiClient.post(API.SUPER_ADMIN.SUBSCRIPTION_REJECT(id), { rejectionReason });
  return res.data.data;
}

// 7. PG Deletion Requests
export async function getSuperAdminPgDeletionRequests(params?: {
  page?: number;
  limit?: number;
  status?: string;
}): Promise<{ data: any[]; pagination: Pagination }> {
  const res = await apiClient.get(API.SUPER_ADMIN.PG_DELETION_REQUESTS, { params });
  return res.data;
}

export async function getSuperAdminPgDeletionRequestById(id: string): Promise<any> {
  const res = await apiClient.get(API.SUPER_ADMIN.PG_DELETION_REQUEST_BY_ID(id));
  return res.data.data;
}

export async function rejectSuperAdminPgDeletionRequest(
  id: string,
  rejectionReason: string,
): Promise<any> {
  const res = await apiClient.post(API.SUPER_ADMIN.PG_DELETION_REJECT(id), { rejectionReason });
  return res.data.data;
}

export async function deactivateSuperAdminPgForDeletion(id: string): Promise<any> {
  const res = await apiClient.post(API.SUPER_ADMIN.PG_DELETION_DEACTIVATE(id));
  return res.data.data;
}

export async function permanentDeleteSuperAdminPg(
  id: string,
  confirmation: string,
): Promise<any> {
  const res = await apiClient.post(API.SUPER_ADMIN.PG_DELETION_DELETE(id), { confirmation });
  return res.data;
}

// 8. Audit Logs
export async function getSuperAdminAuditLogs(params?: {
  page?: number;
  limit?: number;
  actorRole?: string;
  action?: string;
  entityType?: string;
  search?: string;
  fromDate?: string;
  toDate?: string;
}): Promise<{ data: any[]; pagination: Pagination }> {
  const res = await apiClient.get(API.SUPER_ADMIN.AUDIT_LOGS, { params });
  return res.data;
}

// 9. OTP Credential Security
export async function requestSuperAdminOtp(input: {
  type: "EMAIL" | "PASSWORD";
  targetValue?: string;
}): Promise<any> {
  const res = await apiClient.post(API.SUPER_ADMIN.REQUEST_OTP, input);
  return res.data;
}

export async function verifySuperAdminOtpAndUpdate(input: {
  type: "EMAIL" | "PASSWORD";
  otp: string;
  newEmail?: string;
  newPassword?: string;
}): Promise<any> {
  const res = await apiClient.post(API.SUPER_ADMIN.VERIFY_OTP, input);
  return res.data;
}
