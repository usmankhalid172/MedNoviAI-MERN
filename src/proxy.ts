import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { decideGuard, resolveRole } from "@/lib/auth/roleGuard";

/**
 * Route guard (Next.js 16 "proxy" convention, formerly middleware).
 *
 * Protects /doctor/* (doctor), /patient/* (patient) and /admin/* (admin):
 * - unauthenticated  -> /login?next=<path>
 * - wrong role       -> /unauthorized
 *
 * Role is read from public.profiles when that table exists, falling
 * back to user_metadata until the Phase 2 migration is applied
 * (supabase/migrations/20261231_profiles_roles_verification.sql).
 * The browser client (src/lib/supabase.ts) stores the session in
 * cookies via @supabase/ssr so this guard can see it.
 *
 * If Supabase env vars are missing the guard cannot verify anyone, so
 * protected areas redirect to /login instead of failing open.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let response = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    const decision = decideGuard({
      pathname,
      isAuthenticated: false,
      role: null,
    });
    if (decision.action === "redirect") {
      return NextResponse.redirect(new URL(decision.to, request.url));
    }
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  let profileRole: unknown = null;
  if (user) {
    // Defensive: profiles table may not exist until the migration runs.
    const { data, error } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (!error) {
      profileRole = (data as { role?: unknown } | null)?.role ?? null;
    }
  }

  const decision = decideGuard({
    pathname,
    isAuthenticated: Boolean(user),
    role: resolveRole({
      profileRole,
      metadataRole: user?.user_metadata?.role,
    }),
  });

  if (decision.action === "redirect") {
    const redirectResponse = NextResponse.redirect(
      new URL(decision.to, request.url)
    );
    // Preserve any refreshed auth cookies on the redirect.
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: ["/doctor/:path*", "/patient/:path*", "/admin/:path*"],
};
