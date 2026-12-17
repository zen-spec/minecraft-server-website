# Authentication Architecture (Supabase SSR)

Lunex Community uses `@supabase/ssr` (`0.12.7`) and `@supabase/supabase-js` (`2.120.1`) with Next.js 15.5.29 App Router.

## 1. Session Refresh Middleware (`src/middleware.ts`)

Next.js 15 executes `src/middleware.ts` (`export async function middleware`), delegating to `updateSession()` in `src/lib/supabase/middleware.ts`:
- Creates a per-request server client using `request.cookies.getAll()` and `setAll(...)` that updates both `request.cookies` and `response.cookies`.
- Calls `supabase.auth.getClaims()` immediately to refresh expired access tokens and pass refreshed cookies to downstream Server Components and the browser.
- Redirects unauthenticated visitors accessing `/dashboard` or `/settings/*` to `/login` while preserving any updated cookies on the redirect response.

## 2. Server Session Verification

All server-side identity checks (`getCurrentUser()`, `requireUser()`) in `src/lib/security/authorization.ts` create a fresh per-request `createClient()` (`src/lib/supabase/server.ts`) and verify the session with `supabase.auth.getUser()`. Client components never determine server authorization.

## 3. Auth Flows

- **Registration (`/register` -> `registerAction`)**:
  - Server Zod validation (`registerFormSchema.strict()`).
  - Availability check via `supabase.rpc("is_username_available")` across both public and private profiles.
  - Calls `supabase.auth.signUp()` passing only `username`, `display_name`, and `minecraft_ign` metadata; PostgreSQL trigger `on_auth_user_created` creates the `profiles` and default `'member'` `user_roles` rows atomically.
- **Login (`/login` -> `loginAction`)**:
  - Authenticates via `supabase.auth.signInWithPassword()`, setting HTTP-compatible SSR auth cookies and returning a uniform `"Invalid email or password."` message on credential errors.
- **Logout (`UserMenu` / `MobileNavigation` -> `logoutAction`)**:
  - Invokes `supabase.auth.signOut()`, revalidates layouts and protected paths, and refreshes the Next.js router.
- **Password Recovery (`/forgot-password` -> `/auth/callback` -> `/reset-password`)**:
  - `requestPasswordRecoveryAction()` calls `supabase.auth.resetPasswordForEmail(..., { redirectTo: "${appUrl}/auth/callback?next=/reset-password" })` and shows a neutral confirmation regardless of account existence.
  - `/auth/callback` exchanges PKCE `code` or verifies `token_hash` + `type`, enforces relative redirect safety against Open Redirects, and redirects to `/reset-password`.
  - `completePasswordRecoveryAction()` calls `supabase.auth.updateUser({ password })` for the authenticated recovery session.
- **Email Verification (`/verify-email` & `/auth/callback`)**:
  - `sendVerificationEmailAction()` calls `supabase.auth.resend({ type: "signup", ... })`.
  - `/auth/callback` and `/verify-email` handle `code` / `token_hash` verification cleanly.
