export type UserRole =
  | "SUPER_ADMIN"
  | "ORGANIZATION_OWNER"
  | "PG_OWNER"
  | "PG_MANAGER";

export type UserStatus = "ACTIVE" | "SUSPENDED";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  tenantId: string | null;
  organizationId?: string | null;
  assignedPgIds?: string[];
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
  planCode?: string;
  otp: string;
  tenantPhoto?: LocalImage;
}

export interface SignupOrganizationRequest {
  orgName: string;
  firstPgName: string;
  firstPgAddress: string;
  latitude?: number;
  longitude?: number;
  gateOpeningTime?: string;
  gateClosingTime?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  password: string;
  ownerLivesInPG?: boolean;
  planCode?: string;
  otp: string;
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
    photo?: string | null;
  };
  user: AuthUser;
}

export interface SignupOrganizationResponse {
  organization: {
    id: string;
    name: string;
    status: string;
  };
  tenant: {
    id: string;
    name: string;
    status: string;
    photo?: string | null;
  };
  user: AuthUser;
}

export interface MeResponse {
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  tenantId: string | null;
  organizationId: string | null;
  assignedPgIds: string[];
  tenant?: {
    id: string;
    name: string;
    status: string;
    photo?: string | null;
  } | null;
  organization?: {
    id: string;
    name: string;
    status: string;
  } | null;
}
