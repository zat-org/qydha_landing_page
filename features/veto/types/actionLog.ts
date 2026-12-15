export type VetoLogType =
  | "add"
  | "delete"
  | "score"
  | "name"
  | "edit"
  | "visible"
  | "visible-all"
  | "obs-save";

export type VetoActionLog = {
  id: string;
  at: number;
  type: VetoLogType;
  name: string;
  message: string;
  from?: string;
  to?: string;
};
