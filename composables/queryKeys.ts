/**
 * Hierarchical TanStack Query keys.
 * Invalidate by prefix, e.g. invalidateQueries({ queryKey: appKeys.tournaments.root }).
 */
export const appKeys = {
  categories: ["categories"] as const,
  leagues: ["leagues"] as const,
  tables: ["tables"] as const,
  refrees: ["refrees"] as const,

  book: ["assets", "book"] as const,
  popup: ["assets", "popup"] as const,
  banners: ["assets", "banners"] as const,

  promoCodes: ["promoCodes"] as const,
  groupCodes: ["groupCodes"] as const,
  influencerCodes: ["influencerCodes"] as const,

  serviceAccounts: ["serviceAccounts"] as const,
  getPermissions: ["serviceAccounts", "permissions"] as const,
  getAccountToken: (id: string) =>
    ["serviceAccounts", "token", id] as const,

  boardSettings: ["boardSettings"] as const,
  notifications: ["notifications"] as const,
  marketing: ["marketing"] as const,

  users: ["users"] as const,
  getAllUsers: (params?: unknown) =>
    ["users", "list", params ?? {}] as const,
  getSingleUser: (id: string) => ["users", "detail", id] as const,
  getMeUser: ["users", "me"] as const,
  getUserRoles: ["users", "roles"] as const,

  dailyStatistics: (params?: unknown) =>
    ["statistics", "overview", params ?? {}] as const,
  financialStatistics: (params?: unknown) =>
    ["statistics", "financial", params ?? {}] as const,
  userStatistics: ["statistics", "users"] as const,
  tournamentRangeStatistics: (params?: unknown) =>
    ["statistics", "tournaments", params ?? {}] as const,

  tournaments: {
    root: ["tournaments"] as const,
    list: (params?: unknown) =>
      ["tournaments", "list", params ?? {}] as const,
    detail: (id: string) => ["tournaments", "detail", id] as const,
    statistics: (id: string) =>
      ["tournaments", "statistics", id] as const,
    statisticsGeneral: (id: string) =>
      ["tournaments", "statistics", "general", id] as const,
    tables: (id: string, placeId: string) =>
      ["tournaments", id, "tables", placeId] as const,
    places: (id: string) => ["tournaments", id, "places"] as const,
    /** Total teams count only (`PageSize=1` → `totalCount`). Under `teams` prefix so list invalidation covers it. */
    teamsCount: (id: string) =>
      ["tournaments", "teams", "count", id] as const,
    teams: (params?: unknown) =>
      ["tournaments", "teams", params ?? {}] as const,
    team: (tournamentId: string, teamId: string) =>
      ["tournaments", tournamentId, "teams", teamId] as const,
    notInGroupTeams: (params?: unknown) =>
      ["tournaments", "teams", "notInGroup", params ?? {}] as const,
    groups: (
      id: string,
      filters?: { stageId?: string; placeId?: string },
    ) =>
      [
        "tournaments",
        id,
        "groups",
        filters?.stageId ?? null,
        filters?.placeId ?? null,
      ] as const,
    groupDetails: (tournamentId: string, groupId: string) =>
      ["tournaments", tournamentId, "groups", groupId] as const,
    referees: (id: string, placeId: string) =>
      ["tournaments", id, "referees", placeId] as const,
    placeModerators: (id: string, placeId: string) =>
      ["tournaments", id, "places", placeId, "moderators"] as const,
    moderators: (params?: unknown) =>
      ["tournaments", "moderators", params ?? {}] as const,
    players: (params?: unknown) =>
      ["tournaments", "players", params ?? {}] as const,
    joinRequests: (params?: unknown) =>
      ["tournaments", "joinRequests", params ?? {}] as const,
    /** Chip counts from GET .../tournament-team-join-requests/summary */
    joinRequestSummary: (id: string) =>
      ["tournaments", "joinRequests", "summary", id] as const,
    acceptedTeams: (params?: unknown) =>
      ["tournaments", "joinRequests", "acceptedTeams", params ?? {}] as const,
    acceptedSingles: (params?: unknown) =>
      [
        "tournaments",
        "joinRequests",
        "acceptedSingles",
        params ?? {},
      ] as const,
    faqs: (id: string) => ["tournaments", id, "faqs"] as const,
    userQuestions: (id: string, params?: unknown) =>
      ["tournaments", id, "userQuestions", params ?? {}] as const,
    match: (...parts: string[]) =>
      ["tournaments", "match", ...parts] as const,
  },

  /** @deprecated Prefer appKeys.tournaments.detail */
  tournament: (id: string) => ["tournaments", "detail", id] as const,
  /** @deprecated Prefer appKeys.tournaments.list */
  allTournaments: ["tournaments", "list"] as const,
  tournamentTables: (id: string, placeId: string) =>
    ["tournaments", id, "tables", placeId] as const,
  tournamentPlaces: (id: string) =>
    ["tournaments", id, "places"] as const,
  tournamentTeams: ["tournaments", "teams"] as const,
  tournamentTeam: (tournamentId: string, teamId: string) =>
    ["tournaments", tournamentId, "teams", teamId] as const,
  tournamentNotInGroupTeams: ["tournaments", "teams", "notInGroup"] as const,
  tournamentGroups: (
    id: string,
    filters?: { stageId?: string; placeId?: string },
  ) =>
    [
      "tournaments",
      id,
      "groups",
      filters?.stageId ?? null,
      filters?.placeId ?? null,
    ] as const,
  tournamentGroupDetails: (tournamentId: string, groupId: string) =>
    ["tournaments", tournamentId, "groups", groupId] as const,
  tournamentReferees: (id: string, placeId: string) =>
    ["tournaments", id, "referees", placeId] as const,
  placeModerators: (id: string, placeId: string) =>
    ["tournaments", id, "places", placeId, "moderators"] as const,
  tournamentModerators: ["tournaments", "moderators"] as const,
  tournamentPlayers: ["tournaments", "players"] as const,
  tournamentJoinRequests: ["tournaments", "joinRequests"] as const,
  tournamentAcceptedTeams: [
    "tournaments",
    "joinRequests",
    "acceptedTeams",
  ] as const,
  tournamentAcceptedSingles: [
    "tournaments",
    "joinRequests",
    "acceptedSingles",
  ] as const,
  tournamentStatistics: (id: string) =>
    ["tournaments", "statistics", id] as const,
  tournamentFaqs: (id: string) => ["tournaments", id, "faqs"] as const,
  tournamentUserQuestions: (id: string, params?: unknown) =>
    ["tournaments", id, "userQuestions", params ?? {}] as const,
  match: (...parts: string[]) =>
    ["tournaments", "match", ...parts] as const,

  adminTourRequests: {
    root: ["tourRequests", "admin"] as const,
    list: (params?: unknown) =>
      ["tourRequests", "admin", "list", params ?? {}] as const,
    detail: (id: string) =>
      ["tourRequests", "admin", "detail", id] as const,
  },
  organizerTourRequests: {
    root: ["tourRequests", "organizer"] as const,
    list: (params?: unknown) =>
      ["tourRequests", "organizer", "list", params ?? {}] as const,
  },
  adminSingleTourRequest: (id: string) =>
    ["tourRequests", "admin", "detail", id] as const,

  userPlayers: (params?: unknown) =>
    ["users", "players", params ?? {}] as const,
};
