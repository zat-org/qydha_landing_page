import type { MaybeRefOrGetter } from "vue";
import type { TournamentGeneralStatistics } from "~/features/tournament/models/tournament";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { appKeys } from "~/composables/queryKeys";

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

function pickRaw(
  source: Record<string, unknown>,
  camel: string,
): unknown {
  const pascal = camel.charAt(0).toUpperCase() + camel.slice(1);
  return source[camel] ?? source[pascal];
}

function pickCount(source: Record<string, unknown>, camel: string): number {
  const raw = pickRaw(source, camel);
  if (raw === undefined || raw === null || raw === "") return 0;
  const n = Number(raw);
  return Number.isFinite(n) ? n : 0;
}

/**
 * Preserves null for median — never coerces missing/null to 0.
 * Returns a finite number when present and valid; otherwise null.
 */
function pickNullableMedian(
  source: Record<string, unknown>,
): number | null {
  const raw = pickRaw(source, "medianMatchDurationMinutes");
  if (raw === undefined || raw === null || raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function normalizeTournamentGeneralStatistics(
  raw: unknown,
): TournamentGeneralStatistics {
  const root = asRecord(raw);
  const nested = asRecord(root.data);
  const body = Object.keys(nested).length ? { ...root, ...nested } : root;

  return {
    participantTeamsCount: pickCount(body, "participantTeamsCount"),
    withdrawnTeamsBeforeFirstMatchCount: pickCount(
      body,
      "withdrawnTeamsBeforeFirstMatchCount",
    ),
    absentTeamsCount: pickCount(body, "absentTeamsCount"),
    medianMatchDurationMinutes: pickNullableMedian(body),
    openRefereeChatEventsCount: pickCount(body, "openRefereeChatEventsCount"),
  };
}

export function useTournamentGeneralStatistics(
  tournamentId: MaybeRefOrGetter<string>,
) {
  const { $api } = useNuxtApp();

  return useAppQuery<TournamentGeneralStatistics>({
    queryKey: () =>
      appKeys.tournaments.statisticsGeneral(toValue(tournamentId)),
    queryFn: async () => {
      const id = toValue(tournamentId);
      const response = await $api(`/tournaments/${id}/statistics/general`);
      const envelope = asRecord(response);
      const inner =
        envelope.data !== undefined && envelope.data !== null
          ? envelope.data
          : response;
      return {
        data: normalizeTournamentGeneralStatistics(inner),
        message:
          typeof envelope.message === "string" ? envelope.message : undefined,
      };
    },
    enabled: () => Boolean(toValue(tournamentId)),
  });
}
