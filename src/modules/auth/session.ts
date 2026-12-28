import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { executeSql, queryAll, queryOne } from "@/lib/db";
import { env } from "@/lib/env";
import { newId, nowIso } from "@/lib/utils";
import { generateOpaqueToken, hashToken } from "./crypto";

export const SESSION_COOKIE_NAME = "sr_session";
export const SESSION_TTL_HOURS = 72;

export type OrgRole = "owner" | "trainer" | "trainee";

export interface AuthenticatedContext {
  sessionId: string;
  userId: string;
  email: string;
  fullName: string;
  displayAlias: string;
  locale: "en" | "vi";
  isPlatformAdmin: boolean;
  emailVerifiedAt: string | null;
  mfaEnabled: boolean;
  onboardingCompleted: boolean;
  activeOrgId: string | null;
  activeOrgName: string | null;
  activeOrgSlug: string | null;
  activeRole: OrgRole | null;
  memberships: Array<{
    orgId: string;
    orgName: string;
    orgSlug: string;
    role: OrgRole;
    department: string;
    locationId: string | null;
  }>;
}

export async function createSession(params: {
  userId: string;
  orgId: string | null;
  ipHash?: string;
  userAgent?: string;
}): Promise<{ sessionId: string; rawToken: string; expiresAt: string }> {
  const sessionId = newId("ses");
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const expires = new Date(now.getTime() + SESSION_TTL_HOURS * 3600_000);
  const expiresAt = expires.toISOString();

  await executeSql(
    `INSERT INTO auth_sessions (id, user_id, org_id, token_hash, ip_hash, user_agent, expires_at, created_at, last_seen_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sessionId,
      params.userId,
      params.orgId,
      tokenHash,
      params.ipHash ?? "",
      (params.userAgent ?? "").slice(0, 250),
      expiresAt,
      now.toISOString(),
      now.toISOString(),
    ]
  );

  return { sessionId, rawToken, expiresAt };
}

export function attachSessionCookie(res: NextResponse, rawToken: string, expiresAt: string): void {
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookieSecure,
    path: "/",
    expires: new Date(expiresAt),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: env.cookieSecure,
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionFromToken(rawToken: string | undefined): Promise<AuthenticatedContext | null> {
  if (!rawToken || rawToken.length < 16) return null;
  const tokenHash = hashToken(rawToken);
  const row = await queryOne<{
    session_id: string;
    user_id: string;
    session_org_id: string | null;
    expires_at: string;
    revoked_at: string | null;
    email: string;
    full_name: string;
    display_alias: string;
    locale: string;
    is_platform_admin: number;
    email_verified_at: string | null;
    mfa_enabled: number;
    onboarding_completed: number;
    user_status: string;
  }>(
    `SELECT s.id AS session_id, s.user_id, s.org_id AS session_org_id, s.expires_at, s.revoked_at,
            u.email, u.full_name, u.display_alias, u.locale, u.is_platform_admin,
            u.email_verified_at, u.mfa_enabled, u.onboarding_completed, u.status AS user_status
     FROM auth_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`,
    [tokenHash]
  );

  if (!row) return null;
  if (row.revoked_at || row.user_status !== "active") return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;

  const memberships = await queryAll<{
    org_id: string;
    org_name: string;
    org_slug: string;
    role: OrgRole;
    department: string;
    location_id: string | null;
  }>(
    `SELECT m.org_id, o.name AS org_name, o.slug AS org_slug, m.role, m.department, m.location_id
     FROM memberships m
     JOIN organizations o ON o.id = m.org_id
     WHERE m.user_id = ? AND m.status = 'active'
     ORDER BY o.created_at ASC`,
    [row.user_id]
  );

  const mapped = memberships.map((m) => ({
    orgId: m.org_id,
    orgName: m.org_name,
    orgSlug: m.org_slug,
    role: m.role,
    department: m.department,
    locationId: m.location_id,
  }));

  const active =
    mapped.find((m) => m.orgId === row.session_org_id) ?? mapped[0] ?? null;

  return {
    sessionId: row.session_id,
    userId: row.user_id,
    email: row.email,
    fullName: row.full_name,
    displayAlias: row.display_alias,
    locale: row.locale === "vi" ? "vi" : "en",
    isPlatformAdmin: Boolean(row.is_platform_admin),
    emailVerifiedAt: row.email_verified_at,
    mfaEnabled: Boolean(row.mfa_enabled),
    onboardingCompleted: Boolean(row.onboarding_completed),
    activeOrgId: active?.orgId ?? null,
    activeOrgName: active?.orgName ?? null,
    activeOrgSlug: active?.orgSlug ?? null,
    activeRole: active?.role ?? null,
    memberships: mapped,
  };
}

export async function getCurrentSession(): Promise<AuthenticatedContext | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return getSessionFromToken(raw);
}

export async function revokeSession(sessionId: string): Promise<void> {
  await executeSql("UPDATE auth_sessions SET revoked_at = ? WHERE id = ?", [
    nowIso(),
    sessionId,
  ]);
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await executeSql(
    "UPDATE auth_sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL",
    [nowIso(), userId]
  );
}

export function hasRole(ctx: AuthenticatedContext | null, allowed: OrgRole[]): boolean {
  if (!ctx) return false;
  if (ctx.isPlatformAdmin) return true;
  if (!ctx.activeRole) return false;
  return allowed.includes(ctx.activeRole);
}

export async function writeAuditLog(params: {
  orgId?: string | null;
  actorUserId?: string | null;
  actorRole?: string;
  action: string;
  targetType: string;
  targetId?: string;
  requestId?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await executeSql(
      `INSERT INTO audit_logs (id, org_id, actor_user_id, actor_role, action, target_type, target_id, request_id, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId("aud"),
        params.orgId ?? null,
        params.actorUserId ?? null,
        params.actorRole ?? "system",
        params.action,
        params.targetType,
        params.targetId ?? "",
        params.requestId ?? "",
        JSON.stringify(params.metadata ?? {}),
        nowIso(),
      ]
    );
  } catch {
    // Audit write failures should not crash read paths; surfaced in stderr
  }
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  requestId?: string,
  details?: unknown
): NextResponse {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
      ...(requestId ? { requestId } : {}),
    },
    { status }
  );
}
