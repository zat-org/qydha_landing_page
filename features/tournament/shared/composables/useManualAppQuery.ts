/**
 * Tournament-facing alias of the shared on-demand query helper.
 * Prefer importing from `~/composables/query/useAppOnDemandQuery` in new code.
 */
export {
  useAppOnDemandQuery as useManualAppQuery,
  awaitInitialQuery,
} from "~/composables/query/useAppOnDemandQuery";
