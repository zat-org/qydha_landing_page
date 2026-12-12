export const PERMISSIONS = {
  tournaments: {
    read: "tournaments:read",
    update: "tournaments:update",
    delete: "tournaments:delete",
  },
  tournamentRequests: {
    read: "tournamentRequests:read",
    create: "tournamentRequests:create",
    cancel: "tournamentRequests:cancel",
    review: "tournamentRequests:review",
  },
  teams: { manage: "teams:manage" },
  tournamentPlayers: { manage: "tournamentPlayers:manage" },
  groups: {
    manage: "groups:manage",
    viewAll: "groups:viewAll",
    notify: "groups:notify",
  },
  rounds: { read: "rounds:read", update: "rounds:update" },
  matches: { create: "matches:create", moderate: "matches:moderate" },
  withdrawals: { read: "withdrawals:read" },
  bracket: { export: "bracket:export" },
  obs: { use: "obs:use" },
  places: { read: "places:read", manage: "places:manage" },
  placeModerators: { manage: "placeModerators:manage" },
  tables: { manage: "tables:manage" },
  faqs: { manage: "faqs:manage" },
  questions: { manage: "questions:manage" },
  moderators: { manage: "moderators:manage" },
  referees: { manage: "referees:manage" },
  users: {
    read: "users:read",
    delete: "users:delete",
    assignRoles: "users:assignRoles",
  },
  statistics: { read: "statistics:read" },
  serviceAccounts: { manage: "serviceAccounts:manage" },
  stream: { read: "stream:read" },
  players: { manage: "players:manage" },
  marketing: { manage: "marketing:manage" },
  codes: { manage: "codes:manage" },
  notifications: { send: "notifications:send" },
  assets: { manage: "assets:manage" },
  fatwat: { manage: "fatwat:manage" },
} as const;

type Leaves<T> = T extends string ? T : { [K in keyof T]: Leaves<T[K]> }[keyof T];

export type Permission = Leaves<typeof PERMISSIONS>;
export type PermissionPattern = Permission | "*" | `${string}:*`;

export type AppRole = "SuperAdmin" | "StaffAdmin" | "Organizer" | "Streamer" | "User";

const P = PERMISSIONS;

const ORGANIZER_PERMISSIONS: Permission[] = [
  P.tournaments.read,
  P.tournamentRequests.read,
  P.tournamentRequests.create,
  P.tournamentRequests.cancel,
  P.tournamentPlayers.manage,
  P.rounds.update,
  P.places.read,
  P.placeModerators.manage,
  P.tables.manage,
  P.faqs.manage,
  P.questions.manage,
  P.moderators.manage,
  P.referees.manage,
];

const STAFF_ADMIN_PERMISSIONS: Permission[] = [
  P.tournaments.read,
  P.tournaments.update,
  P.tournaments.delete,
  P.tournamentRequests.read,
  P.tournamentRequests.review,
  P.teams.manage,
  P.tournamentPlayers.manage,
  P.groups.manage,
  P.groups.viewAll,
  P.groups.notify,
  P.rounds.read,
  P.rounds.update,
  P.matches.create,
  P.withdrawals.read,
  P.obs.use,
  P.bracket.export,
  P.places.read,
  P.places.manage,
  P.placeModerators.manage,
  P.tables.manage,
  P.faqs.manage,
  P.questions.manage,
  P.moderators.manage,
  P.referees.manage,
  P.users.read,
  P.users.delete,
  P.users.assignRoles,
  P.statistics.read,
  P.stream.read,
  P.players.manage,
  P.marketing.manage,
  P.codes.manage,
  P.notifications.send,
  P.assets.manage,
];

export const ROLE_PERMISSIONS: Record<AppRole, PermissionPattern[]> = {
  SuperAdmin: [
    ...STAFF_ADMIN_PERMISSIONS,
    P.serviceAccounts.manage,
    P.fatwat.manage,
  ],
  StaffAdmin: STAFF_ADMIN_PERMISSIONS,
  Organizer: ORGANIZER_PERMISSIONS,
  Streamer: [P.stream.read, P.players.manage],
  User: [],
};

/** Keys are lower-cased tournament privilege levels from `requesterPrivilege.privilege`. */
export const PRIVILEGE_PERMISSIONS: Record<string, PermissionPattern[]> = {
  owner: [P.teams.manage, P.rounds.read, P.matches.moderate],
  admin: [P.teams.manage, P.rounds.read, P.matches.moderate],
  staff: [P.matches.moderate],
};

export const BACKEND_PERMISSION_MAP: Record<string, PermissionPattern[]> = {
  TeamsCRUDs: [P.teams.manage],
  GroupsCRUDs: [P.groups.manage],
  ModifyTournamentData: [P.tournaments.update],
};

export type PermissionSet = ReadonlySet<PermissionPattern>;

export function resolveRolePermissions(roles: readonly string[] | null | undefined): PermissionSet {
  const set = new Set<PermissionPattern>();
  for (const role of roles ?? []) {
    for (const p of ROLE_PERMISSIONS[role as AppRole] ?? []) set.add(p);
  }
  return set;
}

export function resolveTournamentPermissions(
  privilege: string | null | undefined,
  backendPermissions: readonly string[] | null | undefined,
): PermissionSet {
  const set = new Set<PermissionPattern>();
  for (const p of PRIVILEGE_PERMISSIONS[String(privilege ?? "").toLowerCase()] ?? []) set.add(p);
  for (const name of backendPermissions ?? []) {
    for (const p of BACKEND_PERMISSION_MAP[name] ?? []) set.add(p);
  }
  return set;
}

function grants(set: PermissionSet, required: Permission): boolean {
  if (set.has(required) || set.has("*")) return true;
  const resource = required.slice(0, required.indexOf(":"));
  return set.has(`${resource}:*`);
}

/** True when any of `sets` grants any of `required`. */
export function hasPermission(
  sets: PermissionSet | readonly PermissionSet[],
  required: Permission | readonly Permission[],
): boolean {
  const list = (Array.isArray(sets) ? sets : [sets]) as readonly PermissionSet[];
  const wanted = (Array.isArray(required) ? required : [required]) as readonly Permission[];
  return wanted.some((r) => list.some((s) => grants(s, r)));
}
