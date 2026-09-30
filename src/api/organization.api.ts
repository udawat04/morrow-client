import { apiClient } from "./client";
import { API } from "../constants/api";
import type { ApiResponse } from "../types/api.types";
import type { LocalImage } from "../types/auth.types";

export interface PlanUsageData {
  planName: string;
  planType: string;
  planPrice?: number;
  billingPeriod?: string;
  status?: string;
  expiryDate?: string | null;
  features?: Record<string, boolean>;
  currentPgs?: number;
  maxPgs?: number;
  currentMembers?: number;
  maxMembers?: number;
  currentRooms?: number;
  maxRooms?: number;
  currentManagers?: number;
  maxManagers?: number;
  limits?: {
    pgs?: { used: number; max: number; percentage: number };
    members?: { used: number; max: number; percentage: number };
    rooms?: { used: number; max: number; percentage: number };
    managers?: { used: number; max: number; percentage: number };
  };
}

export interface OrganizationDashboardData {
  organization: {
    id: string;
    name: string;
    ownerName: string;
    ownerEmail: string;
    status: string;
  };
  overview: {
    totalPgs: number;
    activePgs: number;
    deactivatedPgs: number;
    totalMembers: number;
    activeMembers: number;
    checkedOutMembers: number;
    totalRooms: number;
    totalCapacity: number;
    occupancyPercentage: number;
    expectedRent: number;
    collectedRent: number;
    pendingRent: number;
    overdueRent: number;
    collectionRate: number;
    todayExpenses: number;
    monthlyExpenses: number;
  };
  pgPerformance: Array<{
    id: string;
    name: string;
    address: string;
    status: string;
    activeMembers: number;
    totalRooms: number;
    capacity: number;
    occupancyPercentage: number;
    expectedRent: number;
    collectedRent: number;
    pendingRent: number;
  }>;
  usage: PlanUsageData | null;
  recentMembers: Array<{
    id: string;
    name: string;
    pgName: string;
    phone: string;
    rentAmount: number;
    joiningDate: string;
    status: string;
  }>;
}

export interface OrganizationPgItem {
  id: string;
  name: string;
  address: string;
  photo: string | null;
  status: string;
  ownerName: string;
  ownerPhone: string;
  gateOpeningTime: string | null;
  gateClosingTime: string | null;
  securityDepositEnabled?: boolean;
  activeMembers: number;
  totalRooms: number;
  capacity: number;
  occupancyPercentage: number;
  managers: Array<{ id: string; name: string; email: string }>;
  pendingDeletionRequest?: {
    id: string;
    status: string;
    reason: string;
    requestedAt: string;
  } | null;
  createdAt: string;
}

export interface OrganizationManagerItem {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  status: string;
  assignedPgs: Array<{
    id: string;
    name: string;
    address: string;
    status: string;
  }>;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface CreatePgRequest {
  name: string;
  address: string;
  latitude?: number;
  longitude?: number;
  gateOpeningTime?: string;
  gateClosingTime?: string;
  rentStartDay?: number;
  rentEndDay?: number;
  ownerName?: string;
  ownerPhone?: string;
  ownerEmail?: string;
  ownerLivesInPG?: boolean;
  securityDepositEnabled?: boolean;
  photo?: LocalImage;
}

export interface CreateManagerRequest {
  name: string;
  email: string;
  phone: string;
  password: string;
  assignedPgIds: string[];
}

export interface ConvertSinglePgRequest {
  orgName: string;
  planCode?: string;
}

export async function getCurrentOrganization(): Promise<any> {
  const response = await apiClient.get<ApiResponse<any>>(API.ORGANIZATIONS.CURRENT);
  return response.data.data;
}

export async function getOrganizationDashboard(): Promise<OrganizationDashboardData> {
  const response = await apiClient.get<ApiResponse<OrganizationDashboardData>>(
    API.ORGANIZATIONS.DASHBOARD,
  );
  return response.data.data;
}

export async function getOrganizationPgs(): Promise<OrganizationPgItem[]> {
  const response = await apiClient.get<ApiResponse<OrganizationPgItem[]>>(
    API.ORGANIZATIONS.PGS,
  );
  return response.data.data;
}

export async function createOrganizationPg(input: CreatePgRequest): Promise<any> {
  if (input.photo) {
    const formData = new FormData();
    formData.append("name", input.name);
    formData.append("address", input.address);
    if (input.latitude !== undefined) formData.append("latitude", String(input.latitude));
    if (input.longitude !== undefined) formData.append("longitude", String(input.longitude));
    if (input.gateOpeningTime) formData.append("gateOpeningTime", input.gateOpeningTime);
    if (input.gateClosingTime) formData.append("gateClosingTime", input.gateClosingTime);
    if (input.rentStartDay !== undefined) formData.append("rentStartDay", String(input.rentStartDay));
    if (input.rentEndDay !== undefined) formData.append("rentEndDay", String(input.rentEndDay));
    if (input.ownerName) formData.append("ownerName", input.ownerName);
    if (input.ownerPhone) formData.append("ownerPhone", input.ownerPhone);
    if (input.ownerEmail) formData.append("ownerEmail", input.ownerEmail);
    if (input.ownerLivesInPG !== undefined) formData.append("ownerLivesInPG", String(input.ownerLivesInPG));
    formData.append("securityDepositEnabled", String(input.securityDepositEnabled ?? false));

    formData.append("photo", {
      uri: input.photo.uri,
      name: input.photo.name,
      type: input.photo.type,
    } as unknown as Blob);

    const response = await apiClient.post<ApiResponse<any>>(
      API.ORGANIZATIONS.PGS,
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );

    return response.data.data;
  }

  const response = await apiClient.post<ApiResponse<any>>(
    API.ORGANIZATIONS.PGS,
    {
      name: input.name,
      address: input.address,
      latitude: input.latitude,
      longitude: input.longitude,
      gateOpeningTime: input.gateOpeningTime,
      gateClosingTime: input.gateClosingTime,
      rentStartDay: input.rentStartDay,
      rentEndDay: input.rentEndDay,
      ownerName: input.ownerName,
      ownerPhone: input.ownerPhone,
      ownerEmail: input.ownerEmail,
      ownerLivesInPG: input.ownerLivesInPG,
      securityDepositEnabled: input.securityDepositEnabled ?? false,
    },
  );

  return response.data.data;
}

export async function getOrganizationManagers(): Promise<OrganizationManagerItem[]> {
  const response = await apiClient.get<ApiResponse<OrganizationManagerItem[]>>(
    API.ORGANIZATIONS.MANAGERS,
  );
  return response.data.data;
}

export async function createOrganizationManager(
  input: CreateManagerRequest,
): Promise<any> {
  const response = await apiClient.post<ApiResponse<any>>(
    API.ORGANIZATIONS.MANAGERS,
    input,
  );
  return response.data.data;
}

export async function updateOrganizationManager(
  id: string,
  input: Partial<CreateManagerRequest> & { status?: string },
): Promise<any> {
  const response = await apiClient.patch<ApiResponse<any>>(
    API.ORGANIZATIONS.MANAGER_BY_ID(id),
    input,
  );
  return response.data.data;
}

export async function deleteOrganizationManager(id: string): Promise<any> {
  const response = await apiClient.delete<ApiResponse<any>>(
    API.ORGANIZATIONS.MANAGER_BY_ID(id),
  );
  return response.data.data;
}

export async function convertFromSinglePg(input: ConvertSinglePgRequest): Promise<any> {
  const response = await apiClient.post<ApiResponse<any>>(
    API.ORGANIZATIONS.CONVERT_FROM_SINGLE_PG,
    input,
  );
  return response.data.data;
}

export async function requestPgDeletion(pgId: string, reason: string): Promise<any> {
  const response = await apiClient.post<ApiResponse<any>>(
    API.PGS.DELETE_REQUEST(pgId),
    { reason },
  );
  return response.data.data;
}

export async function softDeletePg(pgId: string): Promise<any> {
  const response = await apiClient.delete<ApiResponse<any>>(
    API.PGS.DELETE(pgId),
  );
  return response.data.data;
}

export async function deactivatePg(pgId: string): Promise<any> {
  const response = await apiClient.patch<ApiResponse<any>>(
    `/api/tenants/${pgId}/deactivate`,
  );
  return response.data.data;
}

export async function activatePg(pgId: string): Promise<any> {
  const response = await apiClient.patch<ApiResponse<any>>(
    `/api/tenants/${pgId}/activate`,
  );
  return response.data.data;
}

