import { apiClient } from "./client";
import { API } from "../constants/api";
import type { ApiResponse } from "../types/api.types";

export interface PlanItem {
  _id: string;
  name: string;
  code: string;
  type: "SINGLE_PG" | "ORGANIZATION";
  price: number;
  billingPeriod?: string;
  description?: string;
  maxMembers?: number;
  maxRooms?: number;
  maxPgs?: number;
  isPopular?: boolean;
  features?: Record<string, boolean>;
}

export async function getPublicPlans(type?: "SINGLE_PG" | "ORGANIZATION"): Promise<PlanItem[]> {
  const url = type ? `${API.PLANS.BASE}?type=${type}` : API.PLANS.BASE;
  const response = await apiClient.get<ApiResponse<PlanItem[]>>(url);
  return response.data.data;
}
