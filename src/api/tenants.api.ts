import { apiClient } from "./client";
import type { ApiResponse } from "../types/api.types";

export interface PgSettings {
  id: string;
  name: string;
  address: string;
  photo?: string | null;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  ownerLivesInPG: boolean;
  securityDepositEnabled: boolean;
  defaultSecurityDepositAmount: number;
  gateOpeningTime?: string | null;
  gateClosingTime?: string | null;
  rentPaymentWindow: {
    startDay: number;
    endDay: number;
  };
  status: string;
}

export interface UpdatePgSettingsInput {
  name?: string;
  address?: string;
  securityDepositEnabled?: boolean;
  defaultSecurityDepositAmount?: number;
  gateOpeningTime?: string;
  gateClosingTime?: string;
  rentPaymentWindow?: {
    startDay: number;
    endDay: number;
  };
  ownerLivesInPG?: boolean;
}

export async function getPgSettings(pgId: string): Promise<PgSettings> {
  const response = await apiClient.get<ApiResponse<PgSettings>>(`/api/tenants/${pgId}/settings`);
  return response.data.data;
}

export async function updatePgSettings(
  pgId: string,
  input: UpdatePgSettingsInput,
): Promise<PgSettings> {
  const response = await apiClient.patch<ApiResponse<PgSettings>>(
    `/api/tenants/${pgId}/settings`,
    input,
  );
  return response.data.data;
}
