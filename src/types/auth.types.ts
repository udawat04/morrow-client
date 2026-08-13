export type UserRole = "PG_OWNER" | "SUPER_ADMIN";
export type UserStatus = "ACTIVE" | "SUSPENDED";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  tenantId: string | null;
  status?: UserStatus;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LocalImage {
  uri: string;
  name: string;
  type: string;
}

export interface SignupRequest {
  pgName: string;
  pgAddress: string;
  latitude?: number;
  longitude?: number;
  gateOpeningTime?: string;
  gateClosingTime?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  password: string;
  ownerLivesInPG: boolean;
  tenantPhoto?: LocalImage;
}

export interface LoginResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
}

export interface RefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export interface SignupResponse {
  tenant: {
    id: string;
    name: string;
    status: string;
    photo?: string;
  };
  user: AuthUser;
}

export interface MeResponse {
  userId: string;
  tenantId: string | null;
  role: UserRole;
  name: string;
  email: string;
  phone: string | null;
  status: UserStatus;
}
