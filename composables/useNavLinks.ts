import type { NavigationMenuItem } from "@nuxt/ui";
import { useMyAuthStore } from "~/store/Auth";

type UseNavLinksOptions = {
  onSelect?: () => void;
};

type NavLink = Omit<NavigationMenuItem, "children"> & {
  permission?: Permission;
  children?: NavLink[];
};

const NAV_LINKS: NavLink[] = [
  { label: "البطولات", to: "/tournament", permission: PERMISSIONS.tournaments.read },
  { label: "البث", to: "/stream", permission: PERMISSIONS.stream.read },
  {
    label: "الحسابات البرمجية",
    to: "/serviceAccount",
    permission: PERMISSIONS.serviceAccounts.manage,
  },
  { label: "المستخدمين ", to: "/user", permission: PERMISSIONS.users.read },
  { label: "الاحصائيات", to: "/statistics", permission: PERMISSIONS.statistics.read },
  {
    label: "التسويق",
    to: "",
    children: [
      {
        label: "اكواد ",
        to: "/Codes",
        icon: "i-heroicons-code-bracket",
        permission: PERMISSIONS.codes.manage,
      },
      {
        label: "الاشعارات ",
        to: "/notification",
        icon: "i-heroicons-bell",
        permission: PERMISSIONS.notifications.send,
      },
      {
        label: "الملف الثابت",
        to: "/assets",
        icon: "i-heroicons-document",
        permission: PERMISSIONS.assets.manage,
      },
      {
        label: "التسويق",
        to: "/marketing",
        icon: "i-heroicons-megaphone",
        permission: PERMISSIONS.marketing.manage,
      },
    ],
  },
];

export function useNavLinks(options: UseNavLinksOptions = {}) {
  const userStore = useMyAuthStore();
  const { onSelect } = options;

  const withSelect = (item: NavigationMenuItem): NavigationMenuItem => {
    if (!onSelect) return item;
    return {
      ...item,
      onSelect: () => {
        onSelect();
      },
      children: item.children?.map((child) => withSelect(child)),
    };
  };

  const allowed = (items: NavLink[]): NavigationMenuItem[] =>
    items.flatMap(({ permission, children, ...item }) => {
      if (children) {
        const visible = allowed(children);
        return visible.length ? [{ ...item, children: visible }] : [];
      }
      return !permission || userStore.can(permission) ? [item] : [];
    });

  const links = computed<NavigationMenuItem[]>(() => {
    const result = allowed(NAV_LINKS);
    return onSelect ? result.map((item) => withSelect(item)) : result;
  });

  const reversedLinks = computed(() => [...links.value].reverse());

  return { links, reversedLinks };
}
