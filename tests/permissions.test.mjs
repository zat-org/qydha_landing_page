import { test } from "node:test";
import assert from "node:assert/strict";
import {
  PERMISSIONS as P,
  ROLE_PERMISSIONS,
  hasPermission,
  resolveRolePermissions,
  resolveTournamentPermissions,
} from "../utils/permissions.ts";

test("roles resolve to their mapped permissions", () => {
  const staff = resolveRolePermissions(["StaffAdmin"]);
  assert.ok(hasPermission(staff, P.users.read));
  assert.ok(!hasPermission(staff, P.serviceAccounts.manage));

  const superAdmin = resolveRolePermissions(["SuperAdmin"]);
  assert.ok(hasPermission(superAdmin, P.serviceAccounts.manage));
  assert.ok(hasPermission(superAdmin, P.fatwat.manage));
  assert.ok(!hasPermission(staff, P.fatwat.manage));

  const organizer = resolveRolePermissions(["Organizer"]);
  assert.ok(hasPermission(organizer, P.tournamentRequests.create));
  assert.ok(!hasPermission(organizer, P.tournaments.update));
});

test("multiple roles merge, unknown roles grant nothing", () => {
  const set = resolveRolePermissions(["Streamer", "Organizer", "Ghost"]);
  assert.ok(hasPermission(set, P.stream.read));
  assert.ok(hasPermission(set, P.faqs.manage));
  assert.equal(resolveRolePermissions(["Ghost"]).size, 0);
  assert.equal(resolveRolePermissions(undefined).size, 0);
});

test("User role has no permissions", () => {
  assert.deepEqual(ROLE_PERMISSIONS.User, []);
});

test("any-of semantics for permission arrays", () => {
  const set = resolveRolePermissions(["Streamer"]);
  assert.ok(hasPermission(set, [P.users.read, P.stream.read]));
  assert.ok(!hasPermission(set, [P.users.read, P.codes.manage]));
});

test("wildcards", () => {
  assert.ok(hasPermission(new Set(["*"]), P.assets.manage));
  assert.ok(hasPermission(new Set(["users:*"]), P.users.delete));
  assert.ok(!hasPermission(new Set(["users:*"]), P.teams.manage));
});

test("tournament privilege levels map case-insensitively", () => {
  const owner = resolveTournamentPermissions("Owner", null);
  assert.ok(hasPermission(owner, P.teams.manage));
  assert.ok(hasPermission(owner, P.rounds.read));
  assert.ok(!hasPermission(owner, P.tournaments.update));

  const staff = resolveTournamentPermissions("staff", []);
  assert.ok(hasPermission(staff, P.matches.moderate));
  assert.ok(!hasPermission(staff, P.teams.manage));

  assert.equal(resolveTournamentPermissions("Moderatore", null).size, 0);
});

test("backend permission strings map to resource:action", () => {
  const set = resolveTournamentPermissions("User", [
    "TeamsCRUDs",
    "GroupsCRUDs",
    "ModifyTournamentData",
    "SomethingNew",
  ]);
  assert.ok(hasPermission(set, P.teams.manage));
  assert.ok(hasPermission(set, P.groups.manage));
  assert.ok(hasPermission(set, P.tournaments.update));
  assert.equal(set.size, 3);
});

test("global and tournament sets combine", () => {
  const global = resolveRolePermissions(["Organizer"]);
  const tournament = resolveTournamentPermissions("Owner", ["ModifyTournamentData"]);
  assert.ok(!hasPermission(global, P.tournaments.update));
  assert.ok(hasPermission([global, tournament], P.tournaments.update));
});
