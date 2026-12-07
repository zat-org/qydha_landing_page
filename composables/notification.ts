import type {
  INotificationCreate,
  INotificationPopupCreate,
} from "~/models/notification";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { safeMutate } from "~/composables/query/safeMutate";
import { appKeys } from "~/composables/queryKeys";

type SendNotificationVars = {
  new_notification: INotificationCreate | INotificationPopupCreate;
  to: "All" | "User" | "Anonymos";
  user?: string;
};

export const useNotification = () => {
  const { $api } = useNuxtApp();

  const getAllNotifications = () =>
    useAppQuery({
      queryKey: appKeys.notifications,
      queryFn: () => $api("/notifications/users/anonymous"),
    });

  const sendNotificationToAllUsers = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async ({ new_notification, to, user }: SendNotificationVars) => {
        const body = new FormData();
        body.append("actionPath", new_notification.actionPath);
        body.append("actionType", new_notification.actionType);
        body.append("description", new_notification.description);
        body.append("title", new_notification.title);
        if (
          "popUpImage" in new_notification &&
          new_notification.popUpImage instanceof File
        ) {
          body.append("popUpImage", new_notification.popUpImage);
        }

        let target = "";
        if (to === "User" && user) {
          target = user;
        } else if (to === "Anonymos") {
          target = "anonymous";
        }

        await $api(`/notifications/users/${target}`, {
          method: "post",
          body,
        });
      },
    );
    const run = safeMutate(fetchREQ);

    return {
      pending,
      status,
      error,
      fetchREQ: (
        new_notification: INotificationCreate | INotificationPopupCreate,
        to: "All" | "User" | "Anonymos" = "All",
        user?: string,
      ) => run({ new_notification, to, user }),
    };
  };

  return { sendNotificationToAllUsers, getAllNotifications };
};
