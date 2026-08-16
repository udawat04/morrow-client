import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { checkoutMember, createMember, getMember, getMemberHistory, getMembers, updateMember } from "../api/members.api";
import type { MemberFormInput } from "../types/member.types";

export const memberKeys = {
  all: ["members"] as const,
  list: () => [...memberKeys.all, "list"] as const,
  history: () => [...memberKeys.all, "history"] as const,
  detail: (id: string) => [...memberKeys.all, "detail", id] as const,
};

export function useMembers() {
  return useQuery({ queryKey: memberKeys.list(), queryFn: getMembers });
}

export function useMember(id: string) {
  return useQuery({ queryKey: memberKeys.detail(id), queryFn: () => getMember(id), enabled: Boolean(id) });
}

export function useMemberHistory() {
  return useQuery({ queryKey: memberKeys.history(), queryFn: getMemberHistory });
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
