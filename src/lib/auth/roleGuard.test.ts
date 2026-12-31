import { describe, expect, it } from "vitest";
import {
  decideGuard,
  requiredRoleForPath,
  resolveRole,
} from "./roleGuard";

describe("requiredRoleForPath", () => {
  it("maps protected areas to roles", () => {
    expect(requiredRoleForPath("/doctor/dashboard")).toBe("doctor");
    expect(requiredRoleForPath("/doctor")).toBe("doctor");
    expect(requiredRoleForPath("/patient/appointments")).toBe("patient");
    expect(requiredRoleForPath("/admin")).toBe("admin");
    expect(requiredRoleForPath("/admin/doctors")).toBe("admin");
    expect(requiredRoleForPath("/doctors")).toBeNull();
    expect(requiredRoleForPath("/chat")).toBeNull();
    expect(requiredRoleForPath("/")).toBeNull();
  });
});

describe("resolveRole", () => {
  it("prefers the profiles table over user_metadata", () => {
    expect(resolveRole({ profileRole: "patient", metadataRole: "doctor" })).toBe(
      "patient"
    );
    expect(resolveRole({ profileRole: "doctor", metadataRole: "patient" })).toBe(
      "doctor"
    );
  });

  it("falls back to metadata and rejects unknown roles", () => {
    expect(resolveRole({ profileRole: null, metadataRole: "doctor" })).toBe(
      "doctor"
    );
    expect(resolveRole({ profileRole: "admin", metadataRole: "patient" })).toBe("admin");
    // metadata is user-editable: it can never grant admin
    expect(resolveRole({ profileRole: null, metadataRole: "admin" })).toBeNull();
    expect(resolveRole({ profileRole: "superuser", metadataRole: "x" })).toBeNull();
    expect(resolveRole({})).toBeNull();
  });
});

describe("decideGuard", () => {
  it("allows public paths for everyone", () => {
    expect(
      decideGuard({ pathname: "/doctors", isAuthenticated: false, role: null })
    ).toEqual({ action: "allow" });
  });

  it("redirects unauthenticated users to login with next", () => {
    expect(
      decideGuard({
        pathname: "/doctor/dashboard",
        isAuthenticated: false,
        role: null,
      })
    ).toEqual({
      action: "redirect",
      to: "/login?next=%2Fdoctor%2Fdashboard",
    });
  });

  it("redirects wrong role to unauthorized", () => {
    expect(
      decideGuard({
        pathname: "/doctor/dashboard",
        isAuthenticated: true,
        role: "patient",
      })
    ).toEqual({ action: "redirect", to: "/unauthorized" });
    expect(
      decideGuard({
        pathname: "/patient/dashboard",
        isAuthenticated: true,
        role: "doctor",
      })
    ).toEqual({ action: "redirect", to: "/unauthorized" });
  });

  it("allows matching roles", () => {
    expect(
      decideGuard({
        pathname: "/doctor/availability",
        isAuthenticated: true,
        role: "doctor",
      })
    ).toEqual({ action: "allow" });
    expect(
      decideGuard({
        pathname: "/patient/profile",
        isAuthenticated: true,
        role: "patient",
      })
    ).toEqual({ action: "allow" });
  });

  it("treats unknown role as patient (least privilege)", () => {
    expect(
      decideGuard({
        pathname: "/patient/dashboard",
        isAuthenticated: true,
        role: null,
      })
    ).toEqual({ action: "allow" });
    expect(
      decideGuard({
        pathname: "/doctor/dashboard",
        isAuthenticated: true,
        role: null,
      })
    ).toEqual({ action: "redirect", to: "/unauthorized" });
  });
});

describe("admin guard", () => {
  it("redirects unauthenticated /admin to login", () => {
    expect(decideGuard({ pathname: "/admin", isAuthenticated: false, role: null }))
      .toEqual({ action: "redirect", to: "/login?next=%2Fadmin" });
  });
  it("blocks doctor and patient from /admin", () => {
    for (const role of ["doctor", "patient", null] as const) {
      expect(decideGuard({ pathname: "/admin", isAuthenticated: true, role }))
        .toEqual({ action: "redirect", to: "/unauthorized" });
    }
  });
  it("allows admin, and admin does not inherit doctor/patient areas", () => {
    expect(decideGuard({ pathname: "/admin", isAuthenticated: true, role: "admin" }))
      .toEqual({ action: "allow" });
    expect(decideGuard({ pathname: "/doctor/dashboard", isAuthenticated: true, role: "admin" }))
      .toEqual({ action: "redirect", to: "/unauthorized" });
  });
});
