/**
 * Pure role-guard decision logic, shared by src/proxy.ts and tests.
 *
 * Role source of truth (in order):
 * 1. `public.profiles.role` — server-side table added by the Phase 2
 *    migration (supabase/migrations/20261231_profiles_roles_verification.sql).
 * 2. `user_metadata.role` — legacy fallback until the migration is
 *    applied and profiles are backfilled. user_metadata is editable by
 *    the user, so it must stop being authoritative once profiles exist.
 */

export type AppRole = "doctor" | "patient" | "admin";

export type GuardDecision =
  | { action: "allow" }
  | { action: "redirect"; to: string };

export function requiredRoleForPath(pathname: string): AppRole | null {
  if (pathname === "/doctor" || pathname.startsWith("/doctor/")) {
    return "doctor";
  }
  if (pathname === "/patient" || pathname.startsWith("/patient/")) {
    return "patient";
  }
  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    return "admin";
  }
  return null;
}

export function normalizeRole(value: unknown): AppRole | null {
  return value === "doctor" || value === "patient" || value === "admin"
    ? value
    : null;
}

/** profiles row wins over user_metadata; unknown roles resolve to null. */
export function resolveRole(input: {
  profileRole?: unknown;
  metadataRole?: unknown;
}): AppRole | null {
  const fromProfile = normalizeRole(input.profileRole);
  if (fromProfile) return fromProfile;
  // user_metadata is user-editable, so it can never grant admin.
  const fromMetadata = normalizeRole(input.metadataRole);
  return fromMetadata === "admin" ? null : fromMetadata;
}

export function decideGuard(input: {
  pathname: string;
  isAuthenticated: boolean;
  role: AppRole | null;
}): GuardDecision {
  const required = requiredRoleForPath(input.pathname);
  if (!required) return { action: "allow" };

  if (!input.isAuthenticated) {
    const next = encodeURIComponent(input.pathname);
    return { action: "redirect", to: `/login?next=${next}` };
  }

  // Authenticated but role unknown (e.g. profiles not backfilled and no
  // metadata role): treat as patient, the least-privileged role, so
  // doctor areas stay closed while patient areas keep working.
  const effectiveRole: AppRole = input.role ?? "patient";
  if (effectiveRole !== required) {
    return { action: "redirect", to: "/unauthorized" };
  }
  return { action: "allow" };
}
