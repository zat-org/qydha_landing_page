# Join-request dashboard summary — backend API brief

Frontend: `useTournamentLifecycleSummary` / `JoinRequestsLifecycleSummary.vue`

Shipped. Chips read `GET .../tournament-team-join-requests/summary` once. The view model still uses chip names (`pending`, `underReview`, …); `loadJoinSummary()` maps them from the state-based response fields below.

## Previous approach (replaced)

### Global chips (6 calls)

Chip totals used the organizer list endpoint with `pageSize=1` and read **`totalCount`** only. Those calls are the equivalence check for `/summary`, not the dashboard path:

```
GET /tournaments/{tournamentId}/tournament-team-join-requests
```

| UI chip | Query |
|---------|--------|
| قيد المراجعة | `getOnlyStates=WaitingOrganizerConsideration` |
| بانتظار الموافقة | `getOnlyStates=WaitingOrganizerApproval` |
| مقبولة | `getOnlyStates=ApprovedByOrganizer` |
| قائمة الانتظار | `getOnlyStates=InWaitingList` |
| ملغاة | `getOnlyStates=CanceledByOrganizer` |
| بدون تفضيل مكان | `WaitingOrganizerConsideration` + `useSelectedQualificationsPlaceIdFilter=true` + empty `selectedQualificationsPlaceId` |

**Total requests** = sum of the five state chips (organizer-visible pipeline).

### Per-place table

```
GET /tournaments/{tournamentId}/places
```

| UI label | Field |
|----------|--------|
| **السعة** | `competingTeamsCount` |
| **اختاروا** (player preferred) | `selectedJoinRequestsCount` |
| **معيّنة** (system assigned) | `assignedJoinRequestsCount` |

Plus a virtual table row **بدون تفضيل مكان** (`isNoPreference`) whose **اختاروا** count is `waitingOrganizerConsiderationWithoutSelectedQualificationsPlaceCount` from `/summary` (not from `/places`).

### Teams summary (same places API)

| UI label | Field |
|----------|--------|
| الفرق الموجودة | `connectedTeamsCount` |
| الفرق المطلوبة | `competingTeamsCount` |

Tournament total teams still uses one `GET /teams?PageNumber=1&PageSize=1` for `totalCount` only (no page-loop).

---

## Required backend behaviour

1. **`totalCount` must be accurate** when `pageSize=1` (paged wrapper: `data.totalCount` or root `totalCount`).
2. **Places counts** must stay in sync with join-request / team assignment state:
   - `selectedJoinRequestsCount`
   - `assignedJoinRequestsCount`
   - `connectedTeamsCount`
3. **`getOnlyStates`**: one state per request is enough for global chips.
4. **Invalid filter states** (not in list enum): do not use in `getOnlyStates` until supported:
   - `ApprovedFromWaitingList`, `WithdrawnAfterApproval`, `WithdrawnFromWaitingList`

---

## Shipped summary contract

One summary endpoint replaces the **6** list calls for chips:

```
GET /tournaments/{tournamentId}/tournament-team-join-requests/summary
```

Example response:

```json
{
  "waitingOrganizerConsiderationCount": 8,
  "waitingOrganizerApprovalCount": 0,
  "approvedByOrganizerCount": 0,
  "inWaitingListCount": 0,
  "canceledByOrganizerCount": 0,
  "waitingOrganizerConsiderationWithoutSelectedQualificationsPlaceCount": 8,
  "totalCount": 8
}
```

Place rows already come from `GET /places`.
