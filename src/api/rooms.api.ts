import { apiClient } from "./client";
import { API } from "../constants/api";
import type { ApiResponse } from "../types/api.types";
import type { CreateRoomInput, Room, RoomStatus, UpdateRoomInput } from "../types/room.types";
import type { Member } from "../types/member.types";

export async function getRooms(): Promise<Room[]> {
  const response = await apiClient.get<ApiResponse<Room[]>>(API.ROOMS.BASE);
  return response.data.data;
}

export async function getAvailableRooms(): Promise<Room[]> {
  const response = await apiClient.get<ApiResponse<Room[]>>(API.ROOMS.AVAILABLE);
  return response.data.data;
}

export async function getRoom(id: string): Promise<Room> {
  const response = await apiClient.get<ApiResponse<Room>>(API.ROOMS.BY_ID(id));
  return response.data.data;
}

export async function getRoomMembers(id: string): Promise<Member[]> {
  const response = await apiClient.get<ApiResponse<Member[]>>(API.ROOMS.MEMBERS(id));
  return response.data.data;
}

export async function createRoom(input: CreateRoomInput): Promise<Room> {
  const response = await apiClient.post<ApiResponse<Room>>(API.ROOMS.BASE, input);
  return response.data.data;
}

export async function updateRoom(id: string, input: UpdateRoomInput): Promise<Room> {
  const response = await apiClient.patch<ApiResponse<Room>>(API.ROOMS.BY_ID(id), input);
  return response.data.data;
}

export async function updateRoomStatus(id: string, status: RoomStatus): Promise<Room> {
  const response = await apiClient.patch<ApiResponse<Room>>(API.ROOMS.STATUS(id), { status });
  return response.data.data;
}

export async function deactivateRoom(id: string): Promise<Room> {
  const response = await apiClient.delete<ApiResponse<Room>>(API.ROOMS.BY_ID(id));
  return response.data.data;
}
