# Join Request Summary API

## Goal

Replace **6 list calls** (`pageSize=1` for `totalCount` only) with **one** summary endpoint for tournament detail chips.

Frontend consumer: `useTournamentLifecycleSummary` → `loadJoinSummary()` / `JoinRequestsLifecycleSummary.vue`.

Backend: [QydhaBackend#106](https://github.com/zat-org/QydhaBackend/issues/106).

---

## API contract (#106)

| | |
|---|---|
| **Method / path** | `GET /tournaments/{tournamentId}/tournament-team-join-requests/summary` |
| **Auth** | Same as organizer join-request list (`AdminOrTournamentOwnerOrModeratorPermission` / `ViewTournamentData`) |
| **Query params** | None |

### Response envelope

```json
{
  "data": {
    "pending": 8,
    "underReview": 0,
    "accepted": 0,
    "waitingList": 0,
    "canceled": 0,
    "noPreferenceWaiting": 8,
    "total": 8
  },
  "message": "Action Done Successfully."
}
```

| Field | Exact condition |
|---|---|
| `pending` | `WaitingOrganizerConsideration` |
| `underReview` | `WaitingOrganizerApproval` |
| `accepted` | `ApprovedByOrganizer` |
| `waitingList` | `InWaitingList` |
| `canceled` | `CanceledByOrganizer` |
| `noPreferenceWaiting` | `WaitingOrganizerConsideration` and `SelectedQualificationsPlaceId == null` (subset of `pending`; **not** added into `total`) |
| `total` | Sum of the five state counts |

Invitation / withdrawn / `ApprovedFromWaitingList` states are excluded. Empty sets return zeroes.

---

## Frontend status — **done**

| Step | Status |
|---|---|
| Typed `TournamentTeamJoinRequestsSummary` | Done |
| Query key `appKeys.tournaments.joinRequestSummary(id)` | Done (under `joinRequests` prefix → cleared by `invalidateJoinRequestLists`) |
| `loadJoinSummary()` uses one `/summary` + `/places` | Done |
| Paged list for management tabs | Unchanged |
| Places for per-place capacity rows | Unchanged |

Earlier cache work (still relevant):

| Fix | What changed |
|---|---|
| Places called twice | Shared `appKeys.tournaments.places` |
| Teams `pageSize=1` | `appKeys.tournaments.teamsCount(id)` |
| Join tabs ×6 lists | `unmount-on-hide="true"` |

---

## Out of scope for `/summary`

| Keep existing API | Why |
|---|---|
| `GET /places` | Per-place capacity / selected / assigned |
| Paged `.../tournament-team-join-requests` | Management tabs (filters + rows) |

---

## Still open (other efficiency work)

See [`tournament-api-efficiency-revision.md`](./tournament-api-efficiency-revision.md):

- N× group `/matches` on detail
- Final linked-teams via group detail
- Teams total via `PageSize=1` → prefer dashboard field
