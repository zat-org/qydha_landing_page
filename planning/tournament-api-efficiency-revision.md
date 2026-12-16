# Tournament feature — API efficiency revision

Track redundant calls, cache work already done, backend asks, and frontend follow-ups **after** backend enhances.

Related: [`join-request-summary-api.md`](./join-request-summary-api.md) (first backend issue).

---

## Current status

| Item | Status |
|---|---|
| Join chips ×6 (`pageSize=1` counts) | **Done** — FE consumes `/summary` (#106); see join-request summary API |
| Places ×2 on detail lifecycle | **Done (frontend)** — shared Vue Query `appKeys.tournaments.places` |
| Join management tabs ×6 lists | **Done (frontend)** — `unmount-on-hide="true"` |
| FAQs on detail hero | **Done (frontend)** — removed; load only on FAQs page |
| Lifecycle fetch-all-phases | **Done (frontend)** — gated by `detailedState` via `lifecycleFetchNeeds` |
| Teams total via `PageSize=1` | Softened by cache; **later backend** on dashboard |
| Group matches × N on detail | Softened by cache; **later backend** or denormalized counts |
| Final linked teams via group detail | Softened by cache; **later backend** |

---

## Detail page — what fires today

```
GET /tournaments/{id}/dashboard                              ← 1 (needed)
GET /tournaments/{id}/places                                 ← 1 (shared cache)
GET /tournaments/{id}/teams?PageSize=1&State=All             ← 1 (totalCount only)
GET .../tournament-team-join-requests/summary                ← 1 (chips)
GET /groups/{id}/matches × N                                 ← N ⚠
GET /groups/{finalId}                                        ← 1 (linked teams)
```

Teams count + match aggregates remain until dashboard / lifecycle enrichment.

---

## Phase 1 — Join-request `/summary` — **done (FE + BE contract #106)**

**Issue doc:** `planning/join-request-summary-api.md`

```
GET /tournaments/{tournamentId}/tournament-team-join-requests/summary
```

| Field | Meaning |
|---|---|
| `waitingOrganizerConsiderationCount` | `WaitingOrganizerConsideration` |
| `waitingOrganizerApprovalCount` | `WaitingOrganizerApproval` |
| `approvedByOrganizerCount` | `ApprovedByOrganizer` |
| `inWaitingListCount` | `InWaitingList` |
| `canceledByOrganizerCount` | `CanceledByOrganizer` |
| `waitingOrganizerConsiderationWithoutSelectedQualificationsPlaceCount` | Consideration + no preferred place (subset of consideration; not in `totalCount`) |
| `totalCount` | Sum of the five state counts |

**Frontend shipped**

1. Typed `TournamentTeamJoinRequestsSummary`.
2. `loadJoinSummary()` uses one `/summary` query (`appKeys.tournaments.joinRequestSummary`).
3. Paged list for tabs + `/places` for place rows unchanged.

---

## Phase 2 — Backend (later, cheap dashboard fields)

Extend `GET /tournaments/{id}/dashboard` with **cheap** aggregates only (indexed `COUNT`s — avoid heavy match scans on every dashboard hit):

```json
{
  "tournament": {
    "totalTeamsCount": 42,
    "joinRequestSummary": {
      "waitingOrganizerConsiderationCount": 8,
      "waitingOrganizerApprovalCount": 0,
      "approvedByOrganizerCount": 0,
      "inWaitingListCount": 0,
      "canceledByOrganizerCount": 0,
      "waitingOrganizerConsiderationWithoutSelectedQualificationsPlaceCount": 8,
      "totalCount": 8
    },
    "places": [
      {
        "id": "...",
        "stageType": "Qualification",
        "competingTeamsCount": 8,
        "connectedTeamsCount": 4,
        "selectedJoinRequestsCount": 3,
        "assignedJoinRequestsCount": 2
      }
    ]
  }
}
```

| Field | Replaces today |
|---|---|
| `totalTeamsCount` | `/teams?PageSize=1` |
| `joinRequestSummary` | 6× list counts (or dedicated `/summary`) |
| Embedded `places` with count fields | Extra `/places` for lifecycle only |

**Do not** put full per-group match aggregates on every dashboard call unless denormalized on the group row — that can be expensive on large tournaments.

---

## Phase 3 — Backend (optional / careful)

Per-group match progress for lifecycle tree:

| Field on each group | Meaning |
|---|---|
| `matchesTotal` | All matches |
| `matchesFinished` | State `Ended` |
| `matchesRunning` | `Running` / `Paused` |
| `linkedTeamsCount` | Teams linked (esp. final) |

**Preferred approaches (pick one):**

1. Denormalized counters on group, updated when match state changes → safe on dashboard.  
2. Separate lazy endpoint: `GET /tournaments/{id}/lifecycle-summary` when management board mounts.  
3. Keep N× `/matches` but rely on frontend cache (current interim).

---

## Frontend already done (cache)

| Fix | Where |
|---|---|
| Shared places query | `useTournamentLifecycleSummary` + `appKeys.tournaments.places` |
| Teams count key | `appKeys.tournaments.teamsCount(id)` |
| Group matches / final via `fetchQuery` | Same keys as group/bracket (`groupDetails`, `match("getGroupMatch", …)`) |
| Join count via `fetchQuery` | Soft cache within `staleTime` (~45s); still 6 first-load calls |
| Lazy join tabs | `TournamentJoiningRequest.vue` `unmount-on-hide="true"` |

Default query options: `staleTime: 45_000`, `refetchOnWindowFocus: true` (`composables/query/queryClient.ts`).

---

## Frontend follow-ups (solve later — correctness & polish)

Do these even before / after backend; **#1 is important after match cache sharing**.

### Correctness

1. **Invalidate `getGroupMatch` when matches change**  
   Match PUT currently invalidates rounds only. Lifecycle summary can show **stale** finished/running for up to ~45s.  
   Fix: invalidate `appKeys.match("getGroupMatch", tourId, groupId)` (and/or include match keys in overview invalidation).

2. **Align invalidation after overview mutations**  
   `invalidateTournamentOverview` clears `tournaments/{id}/groups/*` but **not** `tournaments/match/getGroupMatch/...`. Extend if lifecycle keeps using match cache.

### Efficiency / cleanup

3. Pass `tour` / places from parent into `TeamJoinRequestsPanel` — avoid extra `getSingelTournament` + `getPlaces` per tab mount.  
4. QA tabs (`TournamentQaManagement`): same lazy pattern `unmount-on-hide="true"`.  
5. Remove or quarantine unused `getTouranmentnumberofUserWantstoIn` (2× legacy `/join-requests/` if revived).  
6. After Phase 1: one `/summary` query key; drop lifecycle count keys.  
7. After Phase 2: read `totalTeamsCount` / embedded places / join summary from dashboard when present; keep fallbacks for old API.

---

## Known risks (watch)

| Risk | Cause | Mitigation |
|---|---|---|
| Stale match aggregates on detail | Cached `getGroupMatch` not invalidated on match update | Frontend follow-up #1 |
| Stale join chips | Count cache + missed invalidation | Phase 1 `/summary` + keep `invalidateJoinRequestLists` |
| Focus refetch spike | Many `getSingelTournament` subscribers + `refetchOnWindowFocus` | Acceptable for now; tighten later if noisy |
| Over-invalidation after join patch | Invalidates join + detail + places | Correct but chatty; narrow later if needed |
| Lazy tab remount delay | Join tab refetch on switch | Acceptable UX tradeoff |
| Legacy vs new join APIs | `/join-requests/` vs `tournament-team-join-requests` | Don’t revive old dual-count helper |

---

## Area map (tournament feature)

| Area | Notes |
|---|---|
| Detail / lifecycle | Main N+1 / count fan-out; cache partial |
| Join requests | Summary API = Phase 1; tabs lazy = done |
| Dashboard reuse | Many screens share detail key — OK with cache |
| Groups / bracket | Own matches/rounds; share match key with lifecycle when possible |
| Places / teams / tables | Mostly fine; teamsCount separate from full list |
| QA / FAQs / questions | Light; QA tabs still keep both mounted |
| Mutations | Overview / teams / join invalidation mostly wired; match→lifecycle gap |

---

## Suggested order

1. ~~Backend + frontend: join-request `/summary`~~ **done** (`join-request-summary-api.md`, #106)  
2. Frontend: **invalidate `getGroupMatch` on match updates**  
3. Backend: cheap dashboard fields (`totalTeamsCount`, optional embedded places)  
4. Frontend: wire dashboard fields, remove fallbacks when stable  
5. Backend (optional): group match aggregates (denormalized or lazy lifecycle endpoint)  
6. Frontend polish: panel props, QA lazy tabs, delete dead join helpers  

---

## Out of scope

- Replacing paged join-request **list** used by management tabs  
- Full match payloads on dashboard  
- Auto-updating old tournaments when global settings change (other planning docs)
