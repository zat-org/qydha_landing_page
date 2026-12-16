import type { IMeUser, UserPlayer } from "~/models/user";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";
import { useTournamentMutation } from "~/features/tournament/shared/composables/useTournamentMutation";

export type UserPlayerMutationResult = {
  data: UserPlayer;
};

async function refreshMeUser() {
  await invalidateAppQueries(appKeys.getMeUser);
}

export const useUserPlayersApi = () => {
  const { $api } = useNuxtApp();

  const getMe = (options?: { enabled?: MaybeRefOrGetter<boolean> }) => {
    return useAppQuery<IMeUser>({
      queryKey: () => appKeys.getMeUser,
      queryFn: () => $api("/users/me"),
      enabled: options?.enabled ?? true,
    });
  };

  const addPlayer = () =>
    useTournamentMutation(
      async (name: string, image?: File | null) => {
        const body = new FormData();
        body.append("name", name);
        if (image) {
          body.append("image", image);
        }
        await $api<UserPlayerMutationResult>("/users/me/players", {
          method: "post",
          body,
        });
      },
      { onSuccess: () => refreshMeUser() },
    );

  const updatePlayerName = () => {
    const mutation = useTournamentMutation(
      async (playerId: string, name: string) => {
        await $api(`/users/me/players/${playerId}`, {
          method: "put",
          body: { name },
          headers: {
            "Content-Type": "application/json",
          },
        });
      },
      { onSuccess: () => refreshMeUser() },
    );

    const fetchREQ = async (playerId: string, name: string) => {
      if (!playerId) {
        throw new Error("Player ID is required");
      }
      await mutation.fetchREQ(playerId, name);
    };

    const { pending, status, error } = mutation;
    return { pending, status, error, fetchREQ };
  };

  const updatePlayerImage = () => {
    const mutation = useTournamentMutation(
      async (playerId: string, image: File) => {
        const body = new FormData();
        body.append("image", image);
        await $api<UserPlayerMutationResult>(
          `/users/me/players/${playerId}/image`,
          {
            method: "patch",
            body,
          },
        );
      },
      { onSuccess: () => refreshMeUser() },
    );

    const fetchREQ = async (playerId: string, image: File) => {
      if (!playerId) {
        throw new Error("Player ID is required");
      }
      await mutation.fetchREQ(playerId, image);
    };

    const { pending, status, error } = mutation;
    return { pending, status, error, fetchREQ };
  };

  const deletePlayer = () => {
    const mutation = useTournamentMutation(
      async (playerId: string) => {
        await $api(`/users/me/players/${playerId}`, {
          method: "delete",
        });
      },
      { onSuccess: () => refreshMeUser() },
    );

    const fetchREQ = async (playerId: string) => {
      if (!playerId) {
        throw new Error("Player ID is required");
      }
      await mutation.fetchREQ(playerId);
    };

    const { pending, status, error } = mutation;
    return { pending, status, error, fetchREQ };
  };

  return {
    getMe,
    addPlayer,
    updatePlayerName,
    updatePlayerImage,
    deletePlayer,
  };
};
