export type PlatformRole = "admin" | "user";
export type AppAccessRole = "admin" | "owner" | "provider";
export type MembershipRole = "admin" | "owner" | "manager" | "staff";

export interface ApiProfileUser {
  _id: string;
  name: string;
  email: string;
  mobile_number?: string;
  bio?: string;
  role?: string;
  status?: string;
  isEmailVerified?: boolean;
  lastLogin?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiAccessMembership {
  id: string;
  name: string;
  email?: string;
  logoUrl?: string;
  status?: string;
  business_type?: string;
  memberId?: string;
  effectiveRole: "owner" | "provider";
  availableRoles: AppAccessRole[];
  rawMemberRole?: MembershipRole | string;
  permissions: string[];
  isBookableProvider?: boolean;
  providerDisplayName?: string;
  timezone?: string;
  currency?: string;
}

export interface ApiAccess {
  platformRole: PlatformRole;
  isSuperAdmin: boolean;
  availableRoles: AppAccessRole[];
  defaultRole?: AppAccessRole;
  defaultRoute?: string;
  memberships: ApiAccessMembership[];
  ownerBusinesses: ApiAccessMembership[];
  providerBusinesses: ApiAccessMembership[];
}

export interface ApiProfile {
  _id: string;
  business?: string | null;
  businesses?: ApiAccessMembership[];
  permissions?: string[];
  role: string;
  status: string;
  user: ApiProfileUser;
  access?: ApiAccess;
  createdAt?: string;
  updatedAt?: string;
  lastLogin?: string;
  isEmailVerified?: boolean;
}

export interface ApiLoginResponse {
  access_token: string;
  user: ApiProfileUser;
  access: ApiAccess;
  business?: string | null;
  businesses?: ApiAccessMembership[];
  role?: string;
}
