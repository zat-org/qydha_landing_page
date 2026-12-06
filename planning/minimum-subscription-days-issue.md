# Minimum subscription days: global default on approve, Admin/Staff editable, organizers never control it

## Summary

Introduce a **global minimum subscription days** setting and change how `minimumSubscriptionDays` is assigned for organizer tournament requests.

- Organizer **never** sets or edits min days at any stage (request create/update, or after tournament creation).
- On **Admin/Staff approve**, open a modal to set min days (default = global min), then approve and create the tournament with that value.
- After tournament exists:
  - **Organizer:** cannot view/edit min days
  - **Admin/Staff:** can update min days
- **Admin/Staff direct tournament creation** stays unchanged (existing create form behavior).
- Global min is only a **default for the approve modal**. It does **not** update existing tournaments and does **not** affect already-created eligibility rules.
- Eligibility is always:

```text
user.subscriptionDays >= tournament.minimumSubscriptionDays
```

- Value meaning:
  - `0` = free (no subscription-days requirement)
  - `>= 1` = user must have at least that many subscription days

---

## Goals

1. Add editable **global minimum subscription days** in dashboard.
2. Remove all organizer control over min days.
3. Require Admin/Staff to set min days at approve time (modal, default from global).
4. Allow Admin/Staff to update min days after tournament creation.
5. Keep Admin/Staff direct create tournament flow unchanged.
6. Keep join eligibility based only on **user days vs tournament days** (not global).

---

## Confirmed product decisions

- **No auto-update** of old tournaments when global min changes.
- Global never affects already-created tournament min days.
- Organizer has **no UI and no permission** to set/override min days at any stage.
- Admin/Staff **direct create tournament** behavior does not change.
- `0` = free; `>= 1` = required subscription days.

---

## Field rules

| Place | Field | Rule |
|--------|--------|------|
| App settings | `globalMinimumSubscriptionDays` | Editable in dashboard; approve-modal default only |
| Creation request (pending) | `minimumSubscriptionDays` | **Nullable** → always `null` for organizer-created requests |
| Approve request | `minimumSubscriptionDays` | **Required**; integer `>= 0` |
| Created tournament | `minimumSubscriptionDays` | Set from approve value; used for join checks |
| Organizer request create/update | `minimumSubscriptionDays` | Hidden; no edit path |
| Organizer tournament update | `minimumSubscriptionDays` | Hidden; no edit path |
| Admin/Staff tournament update | `minimumSubscriptionDays` | Editable |
| Admin/Staff direct create tournament | `minimumSubscriptionDays` | Unchanged existing form |

### Value semantics

- `0` → free tournament (no min subscription days)
- `>= 1` → required subscription days

---

## Permissions

| Acting user | Create request min days | Approve set min days | Update tournament min days | Direct create tournament min days |
|-------------|--------------------------|----------------------|----------------------------|-----------------------------------|
| Organizer | No (hidden, stored `null`) | No | No | N/A |
| Admin | N/A | Yes | Yes | Yes (existing form) |
| Staff | N/A | Yes | Yes | Yes (existing form) |

Permission depends on **current user role**.  
Organizer never controls this field.

---

## Detailed flow

### 1) Global setting

1. Admin (or allowed settings role) sets `globalMinimumSubscriptionDays` in dashboard.
2. Example: global = `10`.
3. Changing global later:
   - updates future approve-modal defaults only
   - does **not** change existing requests/tournaments
   - does **not** change whether already-created tournaments accept users

### 2) Organizer creates/updates request

1. Organizer fills request form.
2. Min-days field is hidden in Add and Update request.
3. Backend stores `minimumSubscriptionDays = null`.
4. Organizer has no way to send/override a real value (UI + API).

### 3) Admin/Staff approve request

1. Click Approve from request list or request details.
2. Modal opens:
   - field: Minimum subscription days
   - default: current global min days
   - editable by Admin/Staff
   - allowed values: `0` (free) or `>= 1`
3. Confirm:
   - validate value
   - save on creation request
   - approve request
   - create tournament with that min days

### 4) After tournament created

1. Organizer tournament update / join-settings:
   - hide min days
   - cannot update
2. Admin/Staff tournament update / join-settings:
   - can update min days (`0` or `>= 1`)
3. Backend enforces same rules.

### 5) User apply/join

Check only tournament value vs user value:

```text
IF tournament.minimumSubscriptionDays == 0
  => allow (free)
ELSE IF user.subscriptionDays >= tournament.minimumSubscriptionDays
  => allow
ELSE
  => reject
```

Global setting is **not** used in this check.

### 6) Admin/Staff direct create tournament

- Existing create/edit forms unchanged.
- They can still set min days there as today (`0` free, `>= 1` required).

---

## Example

1. Global min = `10`
2. Organizer submits request → `minimumSubscriptionDays = null`
3. Admin/Staff approve → modal shows `10`
4. Admin sets `10` (or `0`, or another value) → tournament created with that value
5. User with `5` days:
   - if tournament min = `10` → cannot apply
   - if Admin later updates tournament min to `3` → can apply
6. Admin later changes global to `3`:
   - existing tournament stays `10` (or whatever was saved)
   - only future approve defaults become `3`

---

## Frontend tasks

1. **Organizer Add Request**
   - Hide `minimumSubscriptionDays`
   - Remove required validation
   - Submit `null` / omit field

2. **Organizer Update Request**
   - Keep field hidden
   - No organizer edit path

3. **Request detail**
   - If `null`, show “Set on approve” / “لم يُحدد بعد”
   - If set, show number; treat `0` as free in display

4. **Global settings UI**
   - Add GET/PUT for `globalMinimumSubscriptionDays`
   - Validate integer `>= 0`

5. **Approve modal (Admin/Staff)**
   - Intercept approve in list + details pages
   - Prefill from global min
   - Allow `0` (free) and `>= 1`
   - Submit `{ minimumSubscriptionDays }`
   - Handle loading/errors/refresh

6. **Tournament update / join settings**
   - Organizer: hide min days, do not submit
   - Admin/Staff: show/edit min days (`0` or `>= 1`)
   - Display helper text: `0 = free`, `>=1 = required days`

7. **Admin/Staff direct create tournament**
   - No UX change

8. **Types**
   - Request: `minimumSubscriptionDays: number | null`
   - Approve body: `{ minimumSubscriptionDays: number }`
   - Settings: `globalMinimumSubscriptionDays: number`

---

## Backend tasks

1. Make creation-request `minimumSubscriptionDays` nullable.
2. Add `globalMinimumSubscriptionDays` setting (GET/PUT), integer `>= 0`.
3. Organizer create/update request:
   - accept/store `null`
   - reject/ignore organizer attempts to set non-null
4. Approve API:
   - Admin/Staff only
   - require `minimumSubscriptionDays` (`>= 0`)
   - save on request → approve → create tournament with same value
5. Tournament update / join-settings:
   - Organizer cannot update min days
   - Admin/Staff can update min days (`>= 0`)
6. Join eligibility uses only tournament min days vs user days.
7. Global changes never rewrite existing tournaments/requests.
8. Admin/Staff direct create tournament unchanged.

---

## API contract

### 1) Global minimum days

`GET /app-settings/global-minimum-subscription-days`

```json
{ "globalMinimumSubscriptionDays": 10 }
```

`PUT /app-settings/global-minimum-subscription-days`

```json
{ "globalMinimumSubscriptionDays": 10 }
```

Rules:

- integer `>= 0`
- does not mutate existing tournaments

---

### 2) Create request (organizer)

`POST /tournaments/creation-requests`

```json
{ "minimumSubscriptionDays": null }
```

Rules:

- optional/nullable
- organizer cannot set a real value

---

### 3) Update request (organizer)

`PUT /tournaments/creation-requests/{id}`

```json
{ "minimumSubscriptionDays": null }
```

Rules:

- remains null while pending for organizer flow

---

### 4) Get request detail

`GET /tournaments/creation-requests/{id}`

Pending:

```json
{
  "id": "req_123",
  "state": "Pending",
  "minimumSubscriptionDays": null
}
```

Approved:

```json
{
  "id": "req_123",
  "state": "Approved",
  "minimumSubscriptionDays": 10
}
```

---

### 5) Approve request

`POST /tournaments/creation-requests/{id}/approve`

Request:

```json
{ "minimumSubscriptionDays": 10 }
```

Free example:

```json
{ "minimumSubscriptionDays": 0 }
```

Success example:

```json
{
  "requestId": "req_123",
  "tournamentId": "tour_456",
  "minimumSubscriptionDays": 10,
  "state": "Approved"
}
```

Validation error:

```json
{
  "type": "validation_error",
  "errors": {
    "minimumSubscriptionDays": ["minimumSubscriptionDays is required and must be >= 0"]
  }
}
```

Rules:

- Admin/Staff only
- pending only
- required integer `>= 0`
- create tournament with same value

---

### 6) Update tournament join settings

`PUT /tournaments/{id}/add-players-by-qydha`

```json
{
  "joinRequestStartAt": "2026-12-10T10:00:00Z",
  "joinRequestEndAt": "2026-12-20T10:00:00Z",
  "joinRequestMaxCount": 100,
  "allowedJoinRequestType": "All",
  "minimumSubscriptionDays": 10,
  "addPlayersByQydha": true
}
```

Auth:

- Admin/Staff → allowed
- Organizer → rejected

```json
{
  "type": "forbidden",
  "message": "Only admin or staff can update minimumSubscriptionDays"
}
```

---

### 7) Admin/Staff direct create/update tournament

Existing APIs/forms unchanged.

---

### 8) Apply/join eligibility

```text
tournament.minimumSubscriptionDays == 0
  OR user.subscriptionDays >= tournament.minimumSubscriptionDays
```

Reject example:

```json
{
  "type": "business_rule",
  "message": "User does not meet minimum subscription days",
  "requiredMinimumSubscriptionDays": 10,
  "userSubscriptionDays": 5
}
```

---

## Acceptance criteria

- [ ] Organizer cannot set/edit min days at any stage (request or tournament)
- [ ] Organizer request stores `minimumSubscriptionDays = null`
- [ ] Global min days editable in dashboard
- [ ] Approve modal opens with global default
- [ ] Approve accepts `0` (free) and `>= 1` (required days)
- [ ] Approve creates tournament with chosen min days
- [ ] Changing global does not update existing tournaments
- [ ] Join eligibility uses only user days vs tournament days
- [ ] Organizer cannot update tournament min days (UI + API)
- [ ] Admin/Staff can update tournament min days after creation
- [ ] Admin/Staff direct create tournament form/behavior unchanged

---

## Out of scope

- Auto-updating old tournaments when global min changes
- Any organizer override path for min days
- Redesigning Admin/Staff direct tournament create form
