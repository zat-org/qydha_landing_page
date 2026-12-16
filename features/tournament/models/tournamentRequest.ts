import type { TournamentType } from "./tournamenetType";
import type { TournamentPrize } from "./tournamentPrize";
import type { QualificationsStageInfo } from "./place";

export enum TournamentRequestState {
  Pending = "Pending",
  Approved = "Approved",
  Rejected = "Rejected",
  Canceled = "Canceled",
}

export enum TournamentRequsetFormType {
  Add = "Add",
  Update = "Update",
}

export interface GetTournamentRequestParams {
  searchToken?: string | null | undefined;
  type?: TournamentType | null | undefined;
  state?: TournamentRequestState | null | undefined;
  pageNumber: number;
  pageSize: number;
}

export enum TournamentPlayerJoinRequestType {
  All = "All",
  Single = "Single",
  Team = "Team",
}

export interface TournamentCreationRequest {
  title: string;
  description: string;
  logo: File | undefined;
  contactPhone: string;
  isContactPhoneCall: boolean;
  isContactPhoneWhatsapp: boolean;
  sponsors: File[];
  startAt: string;
  endAt: string;
  type: TournamentType;
  tournamentPrivatePassword?: string;
  addPlayersByQydha: boolean;
  joinRequestEndAt: string;
  joinRequestMaxCount: number;
  joinRequestStartAt: string;
  teamsCount: number;
  tablesCount: number;
  location: {
    longitude: number;
    latitude: number;
  };
  locationDescription: string;
  prizes: TournamentPrize[];
  rules: string[];
  allowedJoinRequestType: TournamentPlayerJoinRequestType;
  /** null = no qualifications stage */
  qualificationsStageInfo: QualificationsStageInfo | null;
}

export interface UpdateTournamentCreationRequest {
  title: string;
  description: string;
  logo: File | undefined;
  remainingSponsorsUrls: string[];
  contactPhone: string;
  isContactPhoneCall: boolean;
  isContactPhoneWhatsapp: boolean;
  sponsors: File[];
  startAt: string;
  endAt: string;
  type: TournamentType;
  tournamentPrivatePassword?: string;
  addPlayersByQydha: boolean;
  joinRequestEndAt?: string;
  joinRequestMaxCount?: number;
  joinRequestStartAt?: string;
  teamsCount: number;
  tablesCount: number;
  location: {
    longitude: number;
    latitude: number;
  };
  locationDescription: string;
  prizes: TournamentPrize[];
  rules: string[];
  allowedJoinRequestType: TournamentPlayerJoinRequestType;
  /** null = no qualifications stage */
  qualificationsStageInfo: QualificationsStageInfo | null;
}

/** Body for POST /tournaments/creation-requests/{id}/approve */
export interface ApproveTournamentCreationRequestDto {
  minimumSubscriptionDays?: number;
}

export interface TournamentRequest {
  id: string;
  title: string;
  type: TournamentType;
  logo: string;
  createdAt: string;
  state: TournamentRequestState;
  createdByUserName: string | null;
  createdByUserId: string;
}

export interface getTournamentRequestResponse {
  data: {
    items: TournamentRequest[];
    currentPage: number;
    totalPages: number;
    pageSize: number;
    totalCount: number;
    hasPervious: boolean;
    hasNext: boolean;
  };
}

export interface DetailTournamentRequest {
  id: string;
  title: string;
  description: string;
  logoUrl: string;
  sponsorsUrls: string[];
  contactPhone: string;
  isContactPhoneCall: boolean;
  isContactPhoneWhatsapp: boolean;
  startAt: string;
  endAt: string;
  type: TournamentType;
  addPlayersByQydha: boolean;
  teamsCount: number;
  tablesCount: number;
  tournamentPrivatePassword: string | null;
  location: {
    longitude: number;
    latitude: number;
  };
  locationDescription: string;
  prizes: TournamentPrize[];
  rules: string[];
  createdAt: string;
  approvedByUserId: string | null;
  approvedByUserName: string | null;
  approvedAt: string | null;
  state: TournamentRequestState;
  joinRequestStartAt: string;
  joinRequestEndAt: string;
  joinRequestMaxCount: number;
  allowedJoinRequestType: TournamentPlayerJoinRequestType;
  /** Set by admin on approve when addPlayersByQydha; null while pending */
  minimumSubscriptionDays: number | null;
  qualificationsStageInfo: QualificationsStageInfo | null;
}
