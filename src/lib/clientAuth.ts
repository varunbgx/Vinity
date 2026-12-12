import type { VinityUser } from "./types";

export const USER_STORAGE_KEY = "vinity_user";
export const AUTH_CHANGE_EVENT = "vinity-auth-change";

export function readStoredUser(): VinityUser | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<VinityUser>;
    if (!parsed.email && !parsed.value) return null;
    const email = (parsed.email || parsed.value || "").trim().toLowerCase();
    return {
      id: parsed.id || "",
      email,
      value: email,
      isAdmin: Boolean(parsed.isAdmin),
    };
  } catch {
    return null;
  }
}

export function writeStoredUser(user: VinityUser): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function removeStoredUser(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(USER_STORAGE_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}
