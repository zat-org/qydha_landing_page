import type { IUpdateBalootBoardSettings } from "~/models/BoardSettings";
import { useMyAuthStore } from "~/store/Auth";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { safeMutate } from "~/composables/query/safeMutate";

export const useBoardSettings = () => {
  const { $api } = useNuxtApp();
  const { user } = storeToRefs(useMyAuthStore());

  const updateBalootBoardSettings = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (_body: IUpdateBalootBoardSettings) => {
        await $api("/users/me/board-settings/baloot", {
          method: "put",
          body: _body,
        });
        if (user.value?.boardSettings?.baloot) {
          user.value.boardSettings.baloot.portrait = _body.portrait;
        }
      },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  return {
    updateBalootBoardSettings,
  };
};
