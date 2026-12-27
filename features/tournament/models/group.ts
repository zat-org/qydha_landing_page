import type { TournamentStageType } from "./place";

export enum GroupState {
  Created = "Created",
  TeamsLinking = "TeamsLinking",
  MatchesGenerated = "MatchesGenerated",
  MatchesRunning = "MatchesRunning",
  MatchesFinished = "MatchesFinished",
  WaitingMatchesStarting = "WaitingMatchesStarting",
}

export enum GroupType {
  Final = "Final",
  Qualification = "Qualification",
}

export interface Group {
  id: string;
  name: string;
  checkInAt: string;
  startPlayAt: string;
  type: GroupType;
  withThirdPlaceMatch: boolean;
  state: GroupState;
  placeId?: string;
  stageId: string;
  stageType: TournamentStageType;
  requesterMatchIds?: string[];
  isRequesterPlaceModerator?: boolean;
}

export interface DetailGroup {
  checkInAt: string;
  id: string;
  name: string;
  startPlayAt: string;
  state: GroupState;
  placeId?: string;
  teams: {
    id: string;
    name: string;
    players: {
      id: string;
      name: string;
      tournamentId: string;
    }[];
    tournamentId: string;
  }[];
  tournamentId: string;
  type: GroupType;
  withThirdPlaceMatch: boolean;
  stageId: string;
  stageType: TournamentStageType;
}


export  interface Round {
  checkInAt: string;
id: string;
name: string;
rounds: Round[];
startPlayAt: string;
state: string;
type: string;
withThirdPlaceMatch: boolean;
}

export interface RoundGroupDetails {
  id: string;
  name: string;
  type: GroupType;
  checkInAt: string;
  startPlayAt: string;
  withThirdPlaceMatch: true;
  state: GroupState;
  stageId: string;
  stageType: TournamentStageType;
  rounds: {
    id: string;
    name: string;
    startAt: string;
    gameSettings: {
      isFlipped: true;
      isAdvancedRecording: true;
      isSakkahMashdodahMode: true;
      showWhoWonDialogOnDraw: true;
      isNumbersSoundEnabled: true;
      isCommentsSoundEnabled: true;
      isEkakShown: true;
      isAklatShown: true;
      sakkasCount: 1;
      isVoiceRecording: true;
    };
    matches: Match[];
  }[];
}

export interface Team {
  groupId: string;
  id: string;
  name: string;
  state: string;
}

export interface DefaultGameSettings {
  isFlipped: boolean;
  isAdvancedRecording: boolean;
  isSakkahMashdodahMode: boolean;
  showWhoWonDialogOnDraw: boolean;
  isNumbersSoundEnabled: boolean;
  isCommentsSoundEnabled: boolean;
  isEkakShown: boolean;
  isAklatShown: boolean;
  sakkasCount: number;
  isVoiceRecording: boolean;
}

export interface GenerateQualificationBracketsPayload {
  defaultGameInterval: string;
  defaultGameSettings: DefaultGameSettings;
}

export interface CreateMatch {
  usedTables: string[];
  defaultGameInterval: string;
  defaultGameSettings: DefaultGameSettings;
}
export type MatchLifecycleState = "Created" | "Running" | "Paused" | "Ended";
export interface MatchTeamSummary {
  id: string;
  name: string;
  players?: { id: string; name: string }[];
}

export interface Match {
  groupId: string;
  id: string;
  level: number;
  name: string;
  matchQualifyThemTeamId: null | string;
  matchQualifyThemTeamName: null | string;
  matchQualifyThemTeam: undefined | Match;
  matchQualifyThemTeamFrom: string | null;
  matchQualifyUsTeamId: null | string;
  matchQualifyUsTeamName: null | string;
  matchQualifyUsTeam: undefined | Match;
  matchQualifyUsTeamFrom: string | null;
  qydhaGameId: string;
  referee: { id: string; username: string };
  startAt: string;
  state: MatchLifecycleState;
  tableName: string;
  tableId: string;
  usTeamId: string;
  usTeamName: string;
  usTeam?: MatchTeamSummary | null;
  themTeam?: MatchTeamSummary | null;
  isMarked: boolean;
  roundName: string;
  themTeamId: string;
  themTeamName: string;
  winner: string | null;
  endReason: string | null;
  maxSakkasCountFromGame: number;
  roundGameSettings?: DefaultGameSettings | null;
  parentMatch: Match | null;
}

export type GroupMatchesPayload = {
  matches: Match[];
  requesterMatchIds: string[];
  isRequesterPlaceModerator?: boolean;
};

function coerceBool(value: unknown): boolean | undefined {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "True") return true;
  if (value === "false" || value === "False") return false;
  return undefined;
}

export function readIsRequesterPlaceModerator(source: unknown): boolean | undefined {
  if (!source || typeof source !== "object") return undefined;
  const obj = source as Record<string, unknown>;
  return coerceBool(
    obj.isRequesterPlaceModerator ??
      obj.IsRequesterPlaceModerator ??
      obj.isPlaceModerator,
  );
}

export function parseGroupMatchesPayload(raw: unknown): GroupMatchesPayload {
  if (Array.isArray(raw)) {
    return { matches: raw as Match[], requesterMatchIds: [] };
  }
  if (!raw || typeof raw !== "object") {
    return { matches: [], requesterMatchIds: [] };
  }
  const obj = raw as {
    matches?: Match[];
    Matches?: Match[];
    requesterMatchIds?: string[];
    RequesterMatchIds?: string[];
  };
  const matches = obj.matches ?? obj.Matches;
  const requesterMatchIds = obj.requesterMatchIds ?? obj.RequesterMatchIds;
  return {
    matches: Array.isArray(matches) ? matches : [],
    requesterMatchIds: Array.isArray(requesterMatchIds) ? requesterMatchIds : [],
    isRequesterPlaceModerator: readIsRequesterPlaceModerator(raw),
  };
}

export interface MatchWithPlayer extends Match {
  player1?: { id: string; name: string; winner: boolean | null };
  player2?: { id: string; name: string; winner: boolean | null };
  next?: number | null;
}
