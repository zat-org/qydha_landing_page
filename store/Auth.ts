import { defineStore } from "pinia";
import type { IUserData } from "~/models/user";

type RequesterPrivilege = {
  privilege?: string | null;
  permissions?: string[] | null;
};

type TournamentAccess = {
  tournamentId: string;
  privilege: string | null;
  permissions: PermissionSet;
};

export const useMyAuthStore = defineStore(
  "myAuthStore",
  () => {
    const user = ref<IUserData | null>(null);
    const logedin = computed(() => {
      return user.value?.jwtToken ? true : false;
    });
    const roles = computed(() => {
      return user.value?.user.roles;
    });
    const BalootBoardSettings = computed(() => {
      return user.value?.boardSettings?.baloot;
    });
    const HandBoardSettings = computed(() => {
      return user.value?.boardSettings?.hand;
    });

    const globalPermissions = computed(() =>
      resolveRolePermissions(user.value ? roles.value : []),
    );

    const tournamentAccess = ref<TournamentAccess | null>(null);

    function setTournamentAccess(
      tournamentId: string,
      requesterPrivilege: RequesterPrivilege | null | undefined,
    ) {
      if (!tournamentId) return;
      tournamentAccess.value = {
        tournamentId,
        privilege: requesterPrivilege?.privilege ?? null,
        permissions: resolveTournamentPermissions(
          requesterPrivilege?.privilege,
          requesterPrivilege?.permissions,
        ),
      };
    }

    function clearTournamentAccess() {
      tournamentAccess.value = null;
    }

    function permissionSetsFor(tournamentId?: string): PermissionSet[] {
      const sets: PermissionSet[] = [globalPermissions.value];
      const access = tournamentAccess.value;
      if (tournamentId && access && access.tournamentId === tournamentId) {
        sets.push(access.permissions);
      }
      return sets;
    }

    function can(
      required: Permission | readonly Permission[],
      options?: { tournamentId?: string },
    ): boolean {
      return hasPermission(permissionSetsFor(options?.tournamentId), required);
    }

    const defaultHomePath = computed(() => {
      if (can(PERMISSIONS.tournaments.read)) return "/tournament";
      if (can(PERMISSIONS.stream.read)) return "/stream";
      return "/me";
    });

    return {
      logedin,
      user,
      roles,
      globalPermissions,
      tournamentAccess,
      setTournamentAccess,
      clearTournamentAccess,
      can,
      defaultHomePath,
      BalootBoardSettings,
      HandBoardSettings,
    };
  },
  {
    persist: [
      {
        storage: piniaPluginPersistedstate.cookies({
          maxAge: 60 * 60 * 24 * 2,
        }),
        pick: [
          "user.jwtToken",
          "user.user.roles",
          "user.user.username",
          "user.user.name",
          "user.user.id",
        ],
      },
      {
        storage: piniaPluginPersistedstate.localStorage(),
        pick: [
          "user.jwtToken",
          "user.user.roles",
          "user.user.username",
          "user.user.name",
          "user.user.id",
          "user.boardsLinks",
        ],
      },
    ],
  }
);
