import { apiClient } from "./client";
import { API } from "../constants/api";
import type { ApiResponse } from "../types/api.types";
import type { Member, MemberFormInput, PaySecurityDepositInput } from "../types/member.types";

function appendValue(formData: FormData, key: string, value: unknown) {
  if (value === undefined || value === null || value === "") return;
  if (value instanceof Date) {
    formData.append(key, value.toISOString());
    return;
  }
  formData.append(key, String(value));
}

function buildMemberFormData(input: MemberFormInput): FormData {
  const formData = new FormData();
  appendValue(formData, "name", input.name);
  appendValue(formData, "email", input.email);
  appendValue(formData, "phone", input.phone);
  appendValue(formData, "whatsappNumber", input.whatsappNumber);
  appendValue(formData, "address", input.address);
  appendValue(formData, "roomId", input.roomId);
  appendValue(formData, "rentAmount", input.rentAmount);
  appendValue(formData, "dateOfBirth", input.dateOfBirth);
  appendValue(formData, "aadhaarNumber", input.aadhaarNumber);
  appendValue(formData, "occupationType", input.occupationType);
  appendValue(formData, "stayType", input.stayType);
  appendValue(formData, "stayDays", input.stayDays);
  appendValue(formData, "stayMonths", input.stayMonths);
  appendValue(formData, "joiningDate", input.joiningDate);
  appendValue(formData, "monthStartDate", input.monthStartDate);
  appendValue(formData, "securityDepositAmount", input.securityDepositAmount);
  appendValue(formData, "securityDepositStatus", input.securityDepositStatus);

  if (input.jobDetails) {
    appendValue(formData, "jobDetails[companyName]", input.jobDetails.companyName);
    appendValue(formData, "jobDetails[jobType]", input.jobDetails.jobType);
    appendValue(formData, "jobDetails[address]", input.jobDetails.address);
  }

  if (input.collegeDetails) {
    appendValue(formData, "collegeDetails[collegeName]", input.collegeDetails.collegeName);
    appendValue(formData, "collegeDetails[address]", input.collegeDetails.address);
    appendValue(formData, "collegeDetails[degree]", input.collegeDetails.degree);
  }

  if (input.photo) {
    formData.append("photo", {
      uri: input.photo.uri,
      name: input.photo.name,
      type: input.photo.type,
    } as unknown as Blob);
  }

  if (input.aadhaarCardPhoto) {
    formData.append("aadhaarCardPhoto", {
      uri: input.aadhaarCardPhoto.uri,
      name: input.aadhaarCardPhoto.name,
      type: input.aadhaarCardPhoto.type,
    } as unknown as Blob);
  }

  if (input.aadhaarCardFrontPhoto) {
    formData.append("aadhaarCardFrontPhoto", {
      uri: input.aadhaarCardFrontPhoto.uri,
      name: input.aadhaarCardFrontPhoto.name,
      type: input.aadhaarCardFrontPhoto.type,
    } as unknown as Blob);
  }

  if (input.aadhaarCardBackPhoto) {
    formData.append("aadhaarCardBackPhoto", {
      uri: input.aadhaarCardBackPhoto.uri,
      name: input.aadhaarCardBackPhoto.name,
      type: input.aadhaarCardBackPhoto.type,
    } as unknown as Blob);
  }

  return formData;
}

export async function getMembers(tenantId?: string | null): Promise<Member[]> {
  const response = await apiClient.get<ApiResponse<any>>(API.MEMBERS.BASE, {
    params: typeof tenantId === "string" && tenantId ? { tenantId } : undefined,
  });
  const data = response.data?.data;
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.members)) return data.members;
  return [];
}

export async function getMemberHistory(tenantId?: string | null): Promise<Member[]> {
  const response = await apiClient.get<ApiResponse<any>>(API.MEMBERS.HISTORY, {
    params: typeof tenantId === "string" && tenantId ? { tenantId } : undefined,
  });
  const data = response.data?.data;
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.members)) return data.members;
  return [];
}

export async function getMember(id: string): Promise<Member> {
  const response = await apiClient.get<ApiResponse<Member>>(API.MEMBERS.BY_ID(id));
  return response.data.data;
}

export async function createMember(input: MemberFormInput): Promise<Member> {
  const response = await apiClient.post<ApiResponse<Member>>(API.MEMBERS.BASE, buildMemberFormData(input), {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
}

export async function updateMember(id: string, input: MemberFormInput): Promise<Member> {
  const response = await apiClient.patch<ApiResponse<Member>>(API.MEMBERS.BY_ID(id), buildMemberFormData(input), {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data.data;
}

export async function checkoutMember(id: string): Promise<Member> {
  const response = await apiClient.post<ApiResponse<Member>>(API.MEMBERS.CHECKOUT(id));
  return response.data.data;
}

export async function payMemberSecurityDeposit(
  id: string,
  input: PaySecurityDepositInput,
): Promise<Member> {
  const response = await apiClient.post<ApiResponse<Member>>(
    `/members/${id}/security-deposit/pay`,
    input,
  );
  return response.data.data;
}

export async function updateMemberSecurityDeposit(
  id: string,
  input: {
    securityDepositAmount?: number;
    securityDepositStatus: "PENDING" | "PAID";
    paymentMethod?: "CASH" | "UPI";
    paymentDate?: Date | string;
    note?: string;
  },
): Promise<Member> {
  const response = await apiClient.patch<ApiResponse<Member>>(
    `/members/${id}/security-deposit`,
    input,
  );
  return response.data.data;
}
