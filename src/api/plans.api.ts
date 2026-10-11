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
  maxManagers?: number;
  isPopular?: boolean;
  features?: Record<string, boolean>;
}

export async function getPublicPlans(type?: "SINGLE_PG" | "ORGANIZATION"): Promise<PlanItem[]> {
  const url = type ? `${API.PLANS.BASE}?type=${type}` : API.PLANS.BASE;
  const response = await apiClient.get<ApiResponse<PlanItem[]>>(url);
  return response.data.data;
}

export interface PlanUsageStats {
  membersUsed: number;
  membersLimit: number;
  membersPercent: number;
  roomsUsed: number;
  roomsLimit: number;
  roomsPercent: number;
  pgsUsed?: number;
  pgsLimit?: number;
  pgsPercent?: number;
}

export interface MySubscriptionResponse {
  subscription: any;
  plan: PlanItem;
  status: string;
  isPendingApproval: boolean;
  isTrial: boolean;
  daysRemaining: number;
  isExpired: boolean;
  showRenewalReminder: boolean;
  limits?: {
    maxMembers: number;
    maxRooms: number;
    maxPgs?: number;
  };
  usage: PlanUsageStats | null;
  rejectionReason: string | null;
}

type SubscriptionChangeCallback = () => void;
const subscriptionListeners = new Set<SubscriptionChangeCallback>();

export function subscribeToSubscriptionChanges(cb: SubscriptionChangeCallback) {
  subscriptionListeners.add(cb);
  return () => {
    subscriptionListeners.delete(cb);
  };
}

export function notifySubscriptionChanged() {
  subscriptionListeners.forEach((cb) => {
    try {
      cb();
    } catch (e) {
      console.warn("Error in subscription listener:", e);
    }
  });
}

export async function getMySubscription(): Promise<MySubscriptionResponse> {
  const response = await apiClient.get<ApiResponse<MySubscriptionResponse>>(API.PLANS.MY_SUBSCRIPTION);
  return response.data.data;
}

export async function selectPlan(planId: string): Promise<any> {
  const response = await apiClient.post<ApiResponse<any>>(API.PLANS.SELECT, { planId });
  notifySubscriptionChanged();
  return response.data.data;
}
