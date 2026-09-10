import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createRoom, deactivateRoom, getAvailableRooms, getRoom, getRoomMembers, getRooms, updateRoom, updateRoomStatus } from "../api/rooms.api";
import type { CreateRoomInput, RoomStatus, UpdateRoomInput } from "../types/room.types";
import { useAuth } from "../auth/auth-context";

export const roomKeys = {
  all: ["rooms"] as const,
  list: (tenantId?: string | null) => [...roomKeys.all, "list", tenantId ?? "default"] as const,
  available: (tenantId?: string | null) => [...roomKeys.all, "available", tenantId ?? "default"] as const,
  detail: (id: string, tenantId?: string | null) => [...roomKeys.all, "detail", id, tenantId ?? "default"] as const,
  members: (id: string, tenantId?: string | null) => [...roomKeys.all, "members", id, tenantId ?? "default"] as const,
};

export function useRooms() {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: roomKeys.list(tenantId), queryFn: getRooms });
}

export function useAvailableRooms() {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: roomKeys.available(tenantId), queryFn: getAvailableRooms });
}

export function useRoom(id: string) {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: roomKeys.detail(id, tenantId), queryFn: () => getRoom(id), enabled: Boolean(id) });
}

export function useRoomMembers(id: string) {
  const { selectedPgId, user } = useAuth();
  const tenantId = selectedPgId ?? user?.tenantId ?? null;
  return useQuery({ queryKey: roomKeys.members(id, tenantId), queryFn: () => getRoomMembers(id), enabled: Boolean(id) });
}

export function useCreateRoom() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input: CreateRoomInput) => createRoom(input), onSuccess: () => { void qc.invalidateQueries({ queryKey: roomKeys.all }); } });
}
export function useUpdateRoom() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }: { id: string; input: UpdateRoomInput }) => updateRoom(id, input), onSuccess: () => { void qc.invalidateQueries({ queryKey: roomKeys.all }); } });
}
export function useUpdateRoomStatus() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, status }: { id: string; status: RoomStatus }) => updateRoomStatus(id, status), onSuccess: () => { void qc.invalidateQueries({ queryKey: roomKeys.all }); } });
}
export function useDeactivateRoom() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: deactivateRoom, onSuccess: () => { void qc.invalidateQueries({ queryKey: roomKeys.all }); } });
}
