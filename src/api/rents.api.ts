import { apiClient } from "./client";
import { API } from "../constants/api";
import type { ApiResponse } from "../types/api.types";
import type { AddRentPaymentInput, Rent, PaymentLog } from "../types/rent.types";

export async function getCurrentRents(): Promise<Rent[]> {
  const response = await apiClient.get<ApiResponse<Rent[]>>(API.RENTS.BASE);
  return response.data.data;
}

export async function refreshRentStatuses(): Promise<void> {
  await apiClient.post(API.RENTS.REFRESH_STATUSES);
}

export async function createRentForMember(memberId: string): Promise<Rent> {
  const response = await apiClient.post<ApiResponse<Rent>>(API.RENTS.MEMBER(memberId));
  return response.data.data;
}

export async function getMemberRent(memberId: string): Promise<Rent[]> {
  const response = await apiClient.get<ApiResponse<Rent[]>>(API.RENTS.MEMBER(memberId));
  return response.data.data;
}

export async function addRentPayment(rentId: string, input: AddRentPaymentInput): Promise<Rent> {
  const response = await apiClient.post<ApiResponse<Rent>>(API.RENTS.PAYMENT(rentId), {
    ...input,
    paymentDate: input.paymentDate?.toISOString(),
  });
  return response.data.data;
}

export async function getAllPayments(): Promise<PaymentLog[]> {
  const response = await apiClient.get<ApiResponse<PaymentLog[]>>(API.RENTS.PAYMENT_HISTORY);
  return response.data.data;
}
