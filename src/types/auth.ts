export type AppRole = "owner" | "admin" | "moderator" | "member";

export type StaffRole = "owner" | "admin" | "moderator";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  emailVerified: boolean;
  createdAt: string;
}

export interface StaffMembershipInfo {
  isStaff: boolean;
  role: AppRole;
  highestRole: StaffRole | null;
}

export interface ActionResult<T = undefined> {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
  code?: string;
}
