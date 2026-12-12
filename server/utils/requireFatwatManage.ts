import type { H3Event } from "h3";
import { jwtDecode } from "jwt-decode";
import {
  PERMISSIONS,
  hasPermission,
  resolveRolePermissions,
} from "../../utils/permissions";

const ROLE_CLAIM =
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

type JwtPayload = {
  exp?: number;
  roles?: string[] | string;
  role?: string[] | string;
  [key: string]: unknown;
};

function asRoleList(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (typeof value === "string" && value.trim()) return [value.trim()];
  return [];
}

function extractRoles(decoded: JwtPayload): string[] {
  const fromClaim = asRoleList(decoded[ROLE_CLAIM]);
  if (fromClaim.length) return fromClaim;
  const fromRoles = asRoleList(decoded.roles);
  if (fromRoles.length) return fromRoles;
  return asRoleList(decoded.role);
}

async function fetchRolesFromApi(token: string): Promise<string[]> {
  const config = useRuntimeConfig();
  const apiBase = String(config.public.apiBase || "").replace(/\/$/, "");
  if (!apiBase) return [];

  try {
    const me = await $fetch<{
      user?: { roles?: string[] };
      roles?: string[];
    }>(`${apiBase}/users/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return me.user?.roles ?? me.roles ?? [];
  } catch {
    return [];
  }
}

export async function requireFatwatManage(event: H3Event) {
  const authHeader = getHeader(event, "authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  }

  let decoded: JwtPayload;
  try {
    decoded = jwtDecode<JwtPayload>(token);
  } catch {
    throw createError({ statusCode: 401, statusMessage: "Invalid token" });
  }

  const now = Math.floor(Date.now() / 1000);
  if (decoded.exp && decoded.exp < now) {
    throw createError({ statusCode: 401, statusMessage: "Token expired" });
  }

  let roles = extractRoles(decoded);
  if (!roles.length) {
    roles = await fetchRolesFromApi(token);
  }

  const perms = resolveRolePermissions(roles);
  if (!hasPermission(perms, PERMISSIONS.fatwat.manage)) {
    throw createError({ statusCode: 403, statusMessage: "Forbidden" });
  }

  return { token, roles };
}
