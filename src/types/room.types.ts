export type RoomType = "SINGLE" | "DOUBLE" | "TRIPLE" | "FOUR_BED" | "CUSTOM";
export type RoomStatus = "AVAILABLE" | "FULL" | "MAINTENANCE" | "INACTIVE";

export interface Room {
  _id: string;
  tenantId: string;
  roomNumber: string;
  roomName?: string;
  floor?: string;
  roomType: RoomType;
  capacity: number;
  defaultRent?: number;
  description?: string;
  status: RoomStatus;
  occupiedBeds: number;
  availableBeds: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoomInput {
  roomNumber: string;
  roomName?: string;
  floor?: string;
  roomType: RoomType;
  capacity: number;
  defaultRent?: number;
  description?: string;
}

export type UpdateRoomInput = Partial<CreateRoomInput>;
