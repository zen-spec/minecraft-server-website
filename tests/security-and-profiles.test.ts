import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { NextRequest } from "next/server";
import {
  avatarPathSchema,
  normalizeUsername,
  profileUpdateSchema,
  sanitizePublicErrorMessage,
  usernameSchema,
  validateSameOrigin,
} from "../src/lib/security/validation";
import {
  FORBIDDEN_PROFILE_FIELDS,
  hasMinimumStaffRole,
  roleToStaffRole,
  toPrivateProfile,
  toPublicProfile,
} from "../src/lib/security/permissions";
import {
  SupabaseConfigError,
  getSupabasePublicConfig,
  normalizeSupabaseUrl,
} from "../src/lib/supabase/config";
import {
  createAvatarSignedUrlResolver,
  isValidUserAvatarPath,
} from "../src/lib/supabase/storage";
import {
  isProtectedPath,
  updateSession,
} from "../src/lib/supabase/middleware";
import {
  AuthorizationError,
  assertProfileOwnership,
  assertStaffAuthorization,
  fetchVerifiedSupabaseUserSafely,
} from "../src/lib/security/authorization";
import { createProfileService } from "../src/features/profiles/services/profile-service";
import {
  loginFormSchema,
  registerFormSchema,
  resetPasswordSchema,
} from "../src/features/auth/schemas/auth-schemas";
import {
  ProfileRepositoryError,
  translatePostgrestError,
} from "../src/server/dal/profiles";
import {
  GET as getMyProfileRoute,
  PATCH as patchMyProfileRoute,
} from "../src/app/api/profiles/me/route";
import { GET as getStaffMeRoute } from "../src/app/api/staff/me/route";
import { GET as authCallbackRoute } from "../src/app/auth/callback/route";
import type { AuthenticatedUser } from "../src/types/auth";
import type { MemberProfileRecord } from "../src/types/profile";

const ENV_SNAPSHOT = { ...process.env };

afterEach(() => {
  for (const key of Object.keys(process.env)) {
    if (!(key in ENV_SNAPSHOT)) {
      delete process.env[key];
    }
  }
  for (const [key, val] of Object.entries(ENV_SNAPSHOT)) {
    process.env[key] = val;
  }
});

const USER_A: AuthenticatedUser = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "alden@example.com",
  name: "Alden Prakoso",
  emailVerified: true,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const PROFILE_A: MemberProfileRecord = {
  id: USER_A.id,
  username: "Alden_Builds",
  usernameNormalized: "alden_builds",
  displayName: "Alden Prakoso",
  minecraftIgn: "AldenSMP",
  bio: "Redstone and medieval builder.",
  avatarPath: `${USER_A.id}/avatar-1.png`,
  isPublic: true,
  createdAt: "2026-01-02T00:00:00.000Z",
  updatedAt: "2026-01-03T00:00:00.000Z",
};

describe("1. Authentication validation & session checks", () => {
  it("validates registration, login, and password reset schemas strictly", () => {
    const validReg = registerFormSchema.safeParse({
      displayName: "Alden Prakoso",
      username: "Alden_SMP",
      minecraftIgn: "AldenSMP",
      email: "alden@example.com",
      password: "Password123",
      confirmPassword: "Password123",
      acceptTerms: true,
    });
    assert.equal(validReg.success, true);

    // Attacker trying to inject a role during signup
    const roleInjectedReg = registerFormSchema.safeParse({
      displayName: "Alden",
      username: "alden_smp",
      email: "alden@example.com",
      password: "Password123",
      confirmPassword: "Password123",
      acceptTerms: true,
      role: "owner",
    });
    assert.equal(roleInjectedReg.success, false);

    assert.equal(
      loginFormSchema.safeParse({ email: "alden@example.com", password: "" })
        .success,
      false
    );
    assert.equal(
      resetPasswordSchema.safeParse({
        password: "Password123",
        confirmPassword: "Mismatch123",
      }).success,
      false
    );
  });

  it("treats expired/rejected Supabase session verification as logged-out null", async () => {
    const expired = await fetchVerifiedSupabaseUserSafely(async () => ({
      auth: {
        getUser: async () => ({
          data: { user: null },
          error: { message: "JWT expired" },
        }),
      },
    }));
    assert.equal(expired, null);

    const threw = await fetchVerifiedSupabaseUserSafely(async () => {
      throw new Error("Network failure");
    });
    assert.equal(threw, null);
  });

  it("protects /dashboard and /settings routes in middleware when unauthenticated", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    assert.equal(isProtectedPath("/dashboard"), true);
    assert.equal(isProtectedPath("/settings/profile"), true);
    assert.equal(isProtectedPath("/forum"), false);

    const req = new NextRequest("http://localhost:3000/dashboard");
    const res = await updateSession(req);
    assert.equal(res.status, 307);
    assert.equal(new URL(res.headers.get("location")!).pathname, "/login");

    const callbackReq = new NextRequest(
      "http://localhost:3000/auth/callback?next=https://evil.example"
    );
    const callbackRes = await authCallbackRoute(callbackReq);
    assert.equal(callbackRes.status, 307);
    assert.equal(
      new URL(callbackRes.headers.get("location")!).origin,
      "http://localhost:3000"
    );
  });
});

describe("2. Profile validation, ownership & privacy (mocked service boundaries)", () => {
  it("normalizes usernames and blocks reserved names", () => {
    const parsed = usernameSchema.safeParse("  Alden_Builds  ");
    assert.equal(parsed.success, true);
    if (parsed.success) {
      assert.equal(normalizeUsername(parsed.data), "alden_builds");
    }
    assert.equal(usernameSchema.safeParse("admin").success, false);
    assert.equal(usernameSchema.safeParse("lunex").success, false);
    assert.equal(usernameSchema.safeParse("a-b").success, false);
  });

  it("rejects forbidden privilege and role fields on profile updates", () => {
    const base = {
      displayName: "Alden Prakoso",
      username: "Alden_Builds",
      minecraftIgn: "AldenSMP",
      bio: "Builder",
      avatarPath: `${USER_A.id}/avatar.png`,
      isPublic: true,
    };

    assert.equal(profileUpdateSchema.safeParse(base).success, true);

    for (const key of FORBIDDEN_PROFILE_FIELDS) {
      const attempt = {
        ...base,
        [key]: key === "reputation" ? 999 : "owner",
      };
      assert.equal(
        profileUpdateSchema.safeParse(attempt).success,
        false,
        `Expected forbidden field "${key}" to fail strict schema validation`
      );
    }
  });

  it("enforces profile ownership and rejects cross-user avatarPath tampering", async () => {
    const owned = assertProfileOwnership(USER_A.id, PROFILE_A, USER_A.id);
    assert.equal(owned.id, USER_A.id);

    assert.throws(
      () =>
        assertProfileOwnership(
          USER_A.id,
          PROFILE_A,
          "22222222-2222-4222-8222-222222222222"
        ),
      (err: unknown) =>
        err instanceof AuthorizationError && err.status === 403
    );

    const service = createProfileService({
      isConfigured: () => true,
      getCurrentUser: async () => USER_A,
      requireUser: async () => USER_A,
      requireProfileOwnership: async () => ({
        user: USER_A,
        profile: PROFILE_A,
      }),
      getStaffMembership: async () => ({
        isStaff: false,
        role: "member",
        highestRole: null,
      }),
      findProfileByUserId: async () => PROFILE_A,
      findProfileByUsernameNormalized: async () => PROFILE_A,
      checkUsernameAvailableInDb: async () => true,
      updateProfileRow: async () => PROFILE_A,
      resolveAvatarUrl: async () => "https://signed.example.test/avatar",
    });

    await assert.rejects(
      () =>
        service.updateOwnMemberProfile({
          displayName: "Alden",
          username: "Alden_Builds",
          avatarPath: "22222222-2222-4222-8222-222222222222/stolen.png",
          isPublic: true,
        }),
      (err: unknown) =>
        err instanceof AuthorizationError && err.status === 403
    );

    assert.equal(
      avatarPathSchema.safeParse(`${USER_A.id}/../other.png`).success,
      false
    );
  });

  it("strips email from public profiles and signs avatars only when authorized", async () => {
    const pub = toPublicProfile(PROFILE_A, "https://signed.example.test/avatar");
    assert.ok(pub);
    assert.equal("email" in pub, false);
    assert.equal(pub.avatarUrl, "https://signed.example.test/avatar");

    const hidden = toPublicProfile({ ...PROFILE_A, isPublic: false });
    assert.equal(hidden, null);

    const priv = toPrivateProfile(
      PROFILE_A,
      USER_A,
      "admin",
      "https://signed.example.test/private"
    );
    assert.equal(priv.email, USER_A.email);
    assert.equal(priv.staffRole, "admin");
    assert.equal(priv.avatarUrl, "https://signed.example.test/private");

    const resolveAvatar = createAvatarSignedUrlResolver({
      isConfigured: () => true,
      hasSecretKey: () => true,
      signWithAdmin: async (path) => `https://signed.example.test/admin/${path}`,
      signWithOwnerSession: async (path) =>
        `https://signed.example.test/owner/${path}`,
    });

    // Private profile avatar MUST be withheld from anonymous users and other members
    const privateProfile = {
      id: USER_A.id,
      avatarPath: PROFILE_A.avatarPath,
      isPublic: false,
    };
    assert.equal(await resolveAvatar(privateProfile, null), null);
    assert.equal(
      await resolveAvatar(privateProfile, "22222222-2222-4222-8222-222222222222"),
      null
    );
    assert.equal(
      await resolveAvatar(privateProfile, USER_A.id),
      `https://signed.example.test/admin/${PROFILE_A.avatarPath}`
    );

    // Public profile avatar gets signed URL, while cross-user paths are rejected
    assert.equal(
      await resolveAvatar(
        { id: USER_A.id, avatarPath: PROFILE_A.avatarPath, isPublic: true },
        null
      ),
      `https://signed.example.test/admin/${PROFILE_A.avatarPath}`
    );
    assert.equal(
      isValidUserAvatarPath(
        USER_A.id,
        "22222222-2222-4222-8222-222222222222/hijack.png"
      ),
      false
    );
    assert.equal(
      isValidUserAvatarPath(USER_A.id, `${USER_A.id}/../hijack.png`),
      false
    );
  });

  it("rejects duplicate usernames both pre-check and on Postgres 23505", async () => {
    const service = createProfileService({
      isConfigured: () => true,
      getCurrentUser: async () => USER_A,
      requireUser: async () => USER_A,
      requireProfileOwnership: async () => ({
        user: USER_A,
        profile: PROFILE_A,
      }),
      getStaffMembership: async () => ({
        isStaff: false,
        role: "member",
        highestRole: null,
      }),
      findProfileByUserId: async () => PROFILE_A,
      findProfileByUsernameNormalized: async () => PROFILE_A,
      checkUsernameAvailableInDb: async () => false,
      updateProfileRow: async () => PROFILE_A,
      resolveAvatarUrl: async () => null,
    });

    await assert.rejects(
      () =>
        service.updateOwnMemberProfile({
          displayName: "Alden",
          username: "Taken_User",
          isPublic: true,
        }),
      (err: unknown) =>
        err instanceof ProfileRepositoryError &&
        err.code === "DUPLICATE_USERNAME"
    );

    assert.throws(
      () =>
        translatePostgrestError({
          code: "23505",
          message: "duplicate key value violates unique constraint",
        }),
      (err: unknown) =>
        err instanceof ProfileRepositoryError &&
        err.code === "DUPLICATE_USERNAME"
    );
  });
});

describe("3. Authorization, API routes, config & origin enforcement", () => {
  it("enforces staff role hierarchy and blocks non-staff users", () => {
    assert.equal(roleToStaffRole("member"), null);
    assert.equal(roleToStaffRole("moderator"), "moderator");
    assert.equal(hasMinimumStaffRole(null, "moderator"), false);
    assert.equal(hasMinimumStaffRole("moderator", "admin"), false);
    assert.equal(hasMinimumStaffRole("owner", "admin"), true);

    assert.throws(
      () =>
        assertStaffAuthorization(
          { isStaff: false, role: "member", highestRole: null },
          "moderator"
        ),
      (err: unknown) =>
        err instanceof AuthorizationError && err.status === 403
    );
  });

  it("rejects unauthenticated requests and cross-origin PATCH on API routes", async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    const meRes = await getMyProfileRoute();
    assert.equal(meRes.status, 401);

    const staffRes = await getStaffMeRoute();
    assert.equal(staffRes.status, 401);

    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_dummy";
    process.env.NEXT_PUBLIC_APP_URL = "https://lunex.example.com";

    const crossOriginReq = new Request("https://lunex.example.com/api/profiles/me", {
      method: "PATCH",
      headers: {
        origin: "https://evil.example.org",
        host: "lunex.example.com",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        displayName: "Alden",
        username: "Alden_Builds",
        isPublic: true,
      }),
    });

    const patchRes = await patchMyProfileRoute(crossOriginReq);
    assert.equal(patchRes.status, 403);
  });

  it("fails clearly on missing Supabase config and redacts secrets", () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    assert.throws(
      () => getSupabasePublicConfig(),
      (err: unknown) =>
        err instanceof SupabaseConfigError &&
        err.missingKeys.includes("NEXT_PUBLIC_SUPABASE_URL") &&
        err.missingKeys.includes("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY")
    );

    const sanitized = sanitizePublicErrorMessage(
      new Error("Invalid sb_secret_12345 token header")
    );
    assert.equal(sanitized.includes("sb_secret_12345"), false);
    assert.equal(
      validateSameOrigin("https://lunex.example.com", "lunex.example.com"),
      true
    );

    assert.equal(
      normalizeSupabaseUrl("https://zpkewyrevjzeyjvnvtvi.supabase.co/rest/v1/"),
      "https://zpkewyrevjzeyjvnvtvi.supabase.co"
    );
    assert.equal(
      normalizeSupabaseUrl("https://zpkewyrevjzeyjvnvtvi.supabase.co/auth/v1"),
      "https://zpkewyrevjzeyjvnvtvi.supabase.co"
    );

    assert.throws(
      () =>
        translatePostgrestError(
          {
            code: "PGRST125",
            message: "Invalid path specified in request URL",
          },
          "test_rpc"
        ),
      (err: unknown) =>
        err instanceof ProfileRepositoryError &&
        err.code === "INVALID_URL" &&
        Boolean(err.correlationId) &&
        !err.message.includes("PGRST125")
    );

    assert.throws(
      () =>
        translatePostgrestError(
          {
            code: "23514",
            message: "new row for relation \"profiles\" violates internal check",
          },
          "test_constraint"
        ),
      (err: unknown) =>
        err instanceof ProfileRepositoryError &&
        err.code === "VALIDATION_CONSTRAINT" &&
        Boolean(err.correlationId) &&
        !err.message.includes("violates internal check")
    );
  });
});

describe("4. SQL migration & RLS policy structure verification (static audit)", () => {
  it("enforces RLS, isolated user_roles, trigger normalization, and private schematics bucket", () => {
    const schemaSql = readFileSync(
      resolve("supabase/migrations/20261216000001_initial_auth_profiles_roles.sql"),
      "utf8"
    );
    const storageSql = readFileSync(
      resolve("supabase/migrations/20261216000002_storage_buckets_and_policies.sql"),
      "utf8"
    );

    assert.match(schemaSql, /ALTER TABLE public\.profiles ENABLE ROW LEVEL SECURITY/);
    assert.match(schemaSql, /ALTER TABLE public\.user_roles ENABLE ROW LEVEL SECURITY/);
    assert.match(schemaSql, /SET search_path = public, pg_temp/);
    assert.match(schemaSql, /USING \(FALSE\)/);
    assert.match(schemaSql, /ON CONFLICT \(id\) DO NOTHING/);
    assert.match(schemaSql, /REVOKE ALL ON FUNCTION public\.handle_new_user\(\) FROM PUBLIC/);
    assert.doesNotMatch(schemaSql, /raw_user_meta_data\s*->>\s*'role'/);

    assert.match(storageSql, /'avatars',\s*'avatars',\s*FALSE,\s*2097152/);
    assert.match(storageSql, /'schematics',\s*'schematics',\s*FALSE,\s*10485760/);
    assert.match(storageSql, /CREATE POLICY avatars_select_own_folder/);
    assert.match(storageSql, /AS RESTRICTIVE/);
    assert.match(storageSql, /storage\.foldername\(name\)/);
    assert.doesNotMatch(storageSql, /CREATE POLICY avatars_select_public_or_owner/);
    assert.doesNotMatch(storageSql, /CREATE POLICY schematics_deny_direct_client_access/);
  });
});
