import type { StaffRole } from "@/types/auth";

export interface MemberProfileRecord {
  id: string;
  username: string;
  usernameNormalized: string;
  displayName: string;
  minecraftIgn: string | null;
  bio: string | null;
  avatarPath: string | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicMemberProfile {
  id: string;
  username: string;
  displayName: string;
  minecraftIgn: string | null;
  bio: string | null;
  avatarPath: string | null;
  avatarUrl: string | null;
  isPublic: boolean;
  createdAt: string;
}

export interface PrivateMemberProfile extends MemberProfileRecord {
  email: string;
  emailVerified: boolean;
  avatarUrl: string | null;
  staffRole: StaffRole | null;
}

export interface ProfileUpdatePayload {
  displayName: string;
  username: string;
  minecraftIgn?: string | null;
  bio?: string | null;
  avatarPath?: string | null;
  isPublic: boolean;
}
