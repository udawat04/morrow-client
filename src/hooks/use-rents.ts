import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addRentPayment, createRentForMember, getCurrentRents, getMemberRent, refreshRentStatuses, getAllPayments } from "../api/rents.api";
import type { AddRentPaymentInput } from "../types/rent.types";
import { useAuth } from "../auth/auth-context";

export const rentKeys = {
  all: ["rents"] as const,
  list: (tenantId?: string | null) => [...rentKeys.all, "list", tenantId ?? "default"] as const,
  member: (memberId: string, tenantId?: string | null) => [...rentKeys.all, "member", memberId, tenantId ?? "default"] as const,
  payments: (tenantId?: string | null) => [...rentKeys.all, "payments", tenantId ?? "default"] as const,
};

export function useCurrentRents() {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: rentKeys.list(tenantId), queryFn: getCurrentRents });
}

export function useMemberRent(memberId: string) {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: rentKeys.member(memberId, tenantId), queryFn: () => getMemberRent(memberId), enabled: Boolean(memberId) });
}

export function useAllPayments() {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: rentKeys.payments(tenantId), queryFn: getAllPayments });
}

export function useCreateRent() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: createRentForMember, onSuccess: () => { void qc.invalidateQueries({ queryKey: rentKeys.all }); } });
}
export function useAddRentPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ rentId, input }: { rentId: string; input: AddRentPaymentInput }) => addRentPayment(rentId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: rentKeys.all });
    },
  });
}
export function useRefreshRentStatuses() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: refreshRentStatuses, onSuccess: () => { void qc.invalidateQueries({ queryKey: rentKeys.all }); } });
}
