import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addRentPayment, createRentForMember, getCurrentRents, getMemberRent, refreshRentStatuses, getAllPayments } from "../api/rents.api";
import type { AddRentPaymentInput } from "../types/rent.types";

export const rentKeys = {
  all: ["rents"] as const,
  list: () => [...rentKeys.all, "list"] as const,
  member: (memberId: string) => [...rentKeys.all, "member", memberId] as const,
  payments: () => [...rentKeys.all, "payments"] as const,
};

export function useCurrentRents() { return useQuery({ queryKey: rentKeys.list(), queryFn: getCurrentRents }); }
export function useMemberRent(memberId: string) { return useQuery({ queryKey: rentKeys.member(memberId), queryFn: () => getMemberRent(memberId), enabled: Boolean(memberId) }); }
export function useAllPayments() { return useQuery({ queryKey: rentKeys.payments(), queryFn: getAllPayments }); }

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
