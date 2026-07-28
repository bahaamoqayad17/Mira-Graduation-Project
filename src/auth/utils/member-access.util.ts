export type CanonicalMemberRole = 'owner' | 'provider';

const OWNER_LEVEL_MEMBER_ROLES = new Set(['owner', 'manager', 'admin']);
const PROVIDER_LEVEL_MEMBER_ROLES = new Set(['provider', 'staff']);

function normalizeRoleValue(role: unknown): string {
  return typeof role === 'string' ? role.trim().toLowerCase() : '';
}

export function normalizeMemberRole(
  role: unknown,
  isBookableProvider: unknown = true,
): CanonicalMemberRole | null {
  const normalizedRole = normalizeRoleValue(role);

  if (OWNER_LEVEL_MEMBER_ROLES.has(normalizedRole)) {
    return 'owner';
  }

  if (PROVIDER_LEVEL_MEMBER_ROLES.has(normalizedRole)) {
    return 'provider';
  }

  if (isBookableProvider !== false) {
    return 'provider';
  }

  return null;
}

export function buildCanonicalMemberRoles(
  role: unknown,
  isBookableProvider: unknown = true,
): CanonicalMemberRole[] {
  const normalizedRole = normalizeRoleValue(role);
  const roles = new Set<CanonicalMemberRole>();

  if (OWNER_LEVEL_MEMBER_ROLES.has(normalizedRole)) {
    roles.add('owner');
  }

  if (
    PROVIDER_LEVEL_MEMBER_ROLES.has(normalizedRole) ||
    isBookableProvider !== false ||
    roles.has('owner')
  ) {
    roles.add('provider');
  }

  return Array.from(roles);
}

export function normalizeRequiredMemberRoles(
  roles: string[],
): Array<'admin' | CanonicalMemberRole> {
  const normalized = new Set<'admin' | CanonicalMemberRole>();

  for (const role of roles) {
    const current = normalizeRoleValue(role);
    if (!current) {
      continue;
    }

    if (current === 'admin') {
      normalized.add('admin');
      continue;
    }

    if (OWNER_LEVEL_MEMBER_ROLES.has(current)) {
      normalized.add('owner');
      continue;
    }

    if (PROVIDER_LEVEL_MEMBER_ROLES.has(current)) {
      normalized.add('provider');
    }
  }

  return Array.from(normalized);
}

export function normalizeTeamMemberRoleInput(
  role: unknown,
): CanonicalMemberRole {
  const normalizedRole = normalizeRoleValue(role);

  if (OWNER_LEVEL_MEMBER_ROLES.has(normalizedRole)) {
    return 'owner';
  }

  return 'provider';
}
