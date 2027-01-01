import { describe, expect, it } from "vitest";
import { parseApiKeys } from "./providers";

describe("parseApiKeys", () => {
  it("parses comma-separated plural keys with rotation order", () => {
    expect(parseApiKeys("k1, k2,k3", undefined)).toEqual(["k1", "k2", "k3"]);
  });
  it("falls back to singular key", () => {
    expect(parseApiKeys(undefined, "solo")).toEqual(["solo"]);
  });
  it("appends singular when not already in plural list", () => {
    expect(parseApiKeys("k1,k2", "k3")).toEqual(["k1", "k2", "k3"]);
    expect(parseApiKeys("k1,k2", "k2")).toEqual(["k1", "k2"]);
  });
  it("returns empty for missing/blank env", () => {
    expect(parseApiKeys(undefined, undefined)).toEqual([]);
    expect(parseApiKeys(" , ", " ")).toEqual([]);
  });
});
