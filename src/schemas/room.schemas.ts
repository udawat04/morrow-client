import { z } from "zod";

export const roomSchema = z.object({
  roomNumber: z.string().trim().min(1, "Room number is required").max(30),
  roomName: z.string().trim().max(100).optional(),
  floor: z.string().trim().max(30).optional(),
  roomType: z.enum(["SINGLE", "DOUBLE", "TRIPLE", "FOUR_BED", "CUSTOM"]),
  capacity: z.coerce.number().int().min(1, "Capacity must be at least 1"),
  defaultRent: z.coerce.number().min(0).optional(),
  description: z.string().trim().max(500).optional(),
});

export type RoomFormValues = z.infer<typeof roomSchema>;
