import type { WhatsappMessageCreateI } from "~/models/marketing";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { useAppOnDemandQuery } from "~/composables/query/useAppOnDemandQuery";
import { safeMutate } from "~/composables/query/safeMutate";
import { appKeys } from "~/composables/queryKeys";

export const useMarketing = () => {
  const { $api } = useNuxtApp();

  const getTemplates = async () => {
    const { data, pending, error, refresh, status, load } =
      useAppOnDemandQuery<string[]>({
        queryKey: appKeys.marketing,
        queryFn: () => $api("/marketing/whatsapp-messages-templates"),
      });

    const fetchREQ = async () => {
      await load();
    };

    return { data, pending, error, refresh, status, fetchREQ };
  };

  const addWhatsAppMessage = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (newMessage: WhatsappMessageCreateI) => {
        await $api("/marketing/whatsapp-messages", {
          method: "post",
          body: newMessage,
        });
      },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  return { getTemplates, addWhatsAppMessage };
};
