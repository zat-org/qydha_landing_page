import type { Permission } from "~/utils/permissions";

declare module "#app" {
  interface PageMeta {
    /** Any one of these grants access; checked by the `permission` middleware. */
    permissions?: Permission[];
  }
}

export {};
