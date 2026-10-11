import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { checkoutMember, createMember, getMember, getMemberHistory, getMembers, payMemberSecurityDeposit, updateMember } from "../api/members.api";
import type { MemberFormInput, PaySecurityDepositInput } from "../types/member.types";
import { useAuth } from "../auth/auth-context";

export const memberKeys = {
  all: ["members"] as const,
  list: (tenantId?: string | null) => [...memberKeys.all, "list", tenantId ?? "default"] as const,
  history: (tenantId?: string | null) => [...memberKeys.all, "history", tenantId ?? "default"] as const,
  detail: (id: string, tenantId?: string | null) => [...memberKeys.all, "detail", id, tenantId ?? "default"] as const,
};

export function useMembers() {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: memberKeys.list(tenantId), queryFn: () => getMembers(tenantId) });
}

export function useMember(id: string) {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: memberKeys.detail(id, tenantId), queryFn: () => getMember(id), enabled: Boolean(id) });
}

export function useMemberHistory() {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: memberKeys.history(tenantId), queryFn: () => getMemberHistory(tenantId) });
}

export function useCreateMember() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: (input: MemberFormInput) => createMember(input), onSuccess: () => {
    void queryClient.invalidateQueries({ queryKey: memberKeys.all });
    void queryClient.invalidateQueries({ queryKey: ["rooms"] });
    void queryClient.invalidateQueries({ queryKey: ["rents"] });
  }});
}

export function useUpdateMember() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }: { id: string; input: MemberFormInput }) => updateMember(id, input), onSuccess: (member) => {
    queryClient.setQueryData(memberKeys.detail(member._id), member);
    void queryClient.invalidateQueries({ queryKey: memberKeys.list() });
    void queryClient.invalidateQueries({ queryKey: ["rooms"] });
    void queryClient.invalidateQueries({ queryKey: ["rents"] });
  }});
}

export function useCheckoutMember() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: checkoutMember, onSuccess: () => {
    void queryClient.invalidateQueries({ queryKey: memberKeys.all });
    void queryClient.invalidateQueries({ queryKey: ["rooms"] });
    void queryClient.invalidateQueries({ queryKey: ["rents"] });
  }});
}

export function usePaySecurityDeposit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PaySecurityDepositInput }) =>
      payMemberSecurityDeposit(id, input),
    onSuccess: (member) => {
      queryClient.setQueryData(memberKeys.detail(member._id), member);
      void queryClient.invalidateQueries({ queryKey: memberKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["rents"] });
      void queryClient.invalidateQueries({ queryKey: ["member-rents", member._id] });
    },
  });
}
