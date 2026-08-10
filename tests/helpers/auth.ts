type TestRole = "owner" | "admin" | "super_admin";

export interface TestAuthSession {
  userId: string;
  role: TestRole;
  organizationId?: string;
  headers: {
    Authorization: string;
  };
}

function createSession(
  role: TestRole,
  userId: string,
  organizationId?: string
): TestAuthSession {
  const token = Buffer.from(
    JSON.stringify({ sub: userId, role, organizationId })
  ).toString("base64url");

  return {
    userId,
    role,
    organizationId,
    headers: {
      Authorization: `Bearer test.${token}.signature`,
    },
  };
}

export function loginAsOwner(
  userId = "user_owner",
  organizationId = "org_test"
): TestAuthSession {
  return createSession("owner", userId, organizationId);
}

export function loginAsAdmin(
  userId = "user_admin",
  organizationId = "org_test"
): TestAuthSession {
  return createSession("admin", userId, organizationId);
}

export function loginAsSuperAdmin(
  userId = "user_super_admin"
): TestAuthSession {
  return createSession("super_admin", userId);
}
