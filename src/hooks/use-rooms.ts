import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createRoom, deactivateRoom, getAvailableRooms, getRoom, getRoomMembers, getRooms, updateRoom, updateRoomStatus } from "../api/rooms.api";
import type { CreateRoomInput, RoomStatus, UpdateRoomInput } from "../types/room.types";

export const roomKeys = {
  all: ["rooms"] as const,
  list: () => [...roomKeys.all, "list"] as const,
  available: () => [...roomKeys.all, "available"] as const,
  detail: (id: string) => [...roomKeys.all, "detail", id] as const,
  members: (id: string) => [...roomKeys.all, "members", id] as const,
};

export function useRooms() { return useQuery({ queryKey: roomKeys.list(), queryFn: getRooms }); }
export function useAvailableRooms() { return useQuery({ queryKey: roomKeys.available(), queryFn: getAvailableRooms }); }
export function useRoom(id: string) { return useQuery({ queryKey: roomKeys.detail(id), queryFn: () => getRoom(id), enabled: Boolean(id) }); }
export function useRoomMembers(id: string) { return useQuery({ queryKey: roomKeys.members(id), queryFn: () => getRoomMembers(id), enabled: Boolean(id) }); }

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
