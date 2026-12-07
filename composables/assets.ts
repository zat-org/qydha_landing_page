import type { IAssetPopUp, IAssetPopUpUpdate } from "~/models/assetPopup";
import type { IAssetBannersPayload } from "~/models/assetBanner";
import { useAssetBannersMockState } from "~/mocks/assetBanners";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { useAppOnDemandQuery } from "~/composables/query/useAppOnDemandQuery";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { safeMutate } from "~/composables/query/safeMutate";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";

export const useAssets = () => {
  const { $api } = useNuxtApp();
  const mockBanners = () => Boolean(useRuntimeConfig().public.mockAssetBanners);

  const getBook = (options?: { immediate?: boolean }) => {
    if (options?.immediate === false) {
      return useAppOnDemandQuery<{ url: string; lastUpdateAt: string }>({
        queryKey: appKeys.book,
        queryFn: () => $api("/assets/baloot-book"),
      });
    }
    return useAppQuery<{ url: string; lastUpdateAt: string }>({
      queryKey: appKeys.book,
      queryFn: () => $api("/assets/baloot-book"),
    });
  };

  const updateBook = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (file: File) => {
        const body = new FormData();
        body.append("file", file);
        await $api("/assets/baloot-book", { method: "put", body });
      },
      { onSuccess: () => invalidateAppQueries(appKeys.book) },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const getPopup = () =>
    useAppQuery<IAssetPopUp>({
      queryKey: appKeys.popup,
      queryFn: () => $api("/assets/popup"),
    });

  const updatePopupData = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (_new_popup: IAssetPopUpUpdate) => {
        await $api("/assets/popup", { method: "put", body: _new_popup });
      },
      { onSuccess: () => invalidateAppQueries(appKeys.popup) },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const updatePopUpImage = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (_image: File) => {
        const body = new FormData();
        body.append("file", _image);
        await $api("/assets/popup/image", { method: "put", body });
      },
      { onSuccess: () => invalidateAppQueries(appKeys.popup) },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const getBanners = () => {
    if (mockBanners()) {
      const s = useAssetBannersMockState();
      return useAppQuery<IAssetBannersPayload>({
        queryKey: appKeys.banners,
        queryFn: () =>
          Promise.resolve({
            data: {
              banners: s.value.banners.map((b) => ({ ...b })),
              activeBannerId: s.value.activeBannerId,
            },
            message: "mock",
          }),
      });
    }
    return useAppQuery<IAssetBannersPayload>({
      queryKey: appKeys.banners,
      queryFn: () => $api("/assets/banners"),
    });
  };

  const onBannersChanged = () => invalidateAppQueries(appKeys.banners);

  const createBanner = () => {
    if (mockBanners()) {
      const s = useAssetBannersMockState();
      const { pending, status, error, fetchREQ } = useAppMutationRequest(
        async (vars: { file: File; linkUrl: string | null }) => {
          const imageUrl = URL.createObjectURL(vars.file);
          const id = `mock-${Date.now()}`;
          s.value = {
            banners: [
              ...s.value.banners,
              { id, imageUrl, linkUrl: vars.linkUrl },
            ],
            activeBannerId: s.value.activeBannerId,
          };
        },
        { onSuccess: onBannersChanged },
      );
      const run = safeMutate(fetchREQ);
      return {
        pending,
        status,
        error,
        fetchREQ: (file: File, linkUrl: string | null) =>
          run({ file, linkUrl }),
      };
    }

    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: { file: File; linkUrl: string | null }) => {
        const fd = new FormData();
        fd.append("file", vars.file);
        if (vars.linkUrl != null && vars.linkUrl.trim() !== "") {
          fd.append("linkUrl", vars.linkUrl.trim());
        }
        await $api("/assets/banners", { method: "post", body: fd });
      },
      { onSuccess: onBannersChanged },
    );
    const run = safeMutate(fetchREQ);
    return {
      pending,
      status,
      error,
      fetchREQ: (file: File, linkUrl: string | null) => run({ file, linkUrl }),
    };
  };

  const updateBanner = () => {
    if (mockBanners()) {
      const s = useAssetBannersMockState();
      const { pending, status, error, fetchREQ } = useAppMutationRequest(
        async (vars: {
          bannerId: string;
          file: File | undefined;
          linkUrl: string | null;
        }) => {
          const idx = s.value.banners.findIndex((b) => b.id === vars.bannerId);
          if (idx === -1) {
            throw new Error("Banner not found");
          }
          const cur = s.value.banners[idx]!;
          let imageUrl = cur.imageUrl;
          if (vars.file) {
            if (cur.imageUrl.startsWith("blob:")) {
              try {
                URL.revokeObjectURL(cur.imageUrl);
              } catch {
                /* ignore */
              }
            }
            imageUrl = URL.createObjectURL(vars.file);
          }
          const nextBanners = [...s.value.banners];
          nextBanners[idx] = { ...cur, imageUrl, linkUrl: vars.linkUrl };
          s.value = { ...s.value, banners: nextBanners };
        },
        { onSuccess: onBannersChanged },
      );
      const run = safeMutate(fetchREQ);
      return {
        pending,
        status,
        error,
        fetchREQ: (
          bannerId: string,
          file: File | undefined,
          linkUrl: string | null,
        ) => run({ bannerId, file, linkUrl }),
      };
    }

    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: {
        id: string;
        file: File | undefined;
        linkUrl: string | null;
      }) => {
        const fd = new FormData();
        if (vars.file) {
          fd.append("file", vars.file);
        }
        fd.append("linkUrl", vars.linkUrl ?? "");
        await $api(`/assets/banners/${vars.id}`, { method: "put", body: fd });
      },
      { onSuccess: onBannersChanged },
    );
    const run = safeMutate(fetchREQ);
    return {
      pending,
      status,
      error,
      fetchREQ: (id: string, file: File | undefined, linkUrl: string | null) =>
        run({ id, file, linkUrl }),
    };
  };

  const setActiveBanner = () => {
    if (mockBanners()) {
      const s = useAssetBannersMockState();
      const { pending, status, error, fetchREQ } = useAppMutationRequest(
        async (bannerId: string | null) => {
          if (
            bannerId !== null &&
            !s.value.banners.some((b) => b.id === bannerId)
          ) {
            throw new Error("Banner not found");
          }
          s.value = { ...s.value, activeBannerId: bannerId };
        },
        { onSuccess: onBannersChanged },
      );
      return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
    }

    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (bannerId: string | null) => {
        await $api("/assets/banners/active", {
          method: "put",
          body: { bannerId },
        });
      },
      { onSuccess: onBannersChanged },
    );
    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const deleteBanner = () => {
    if (mockBanners()) {
      const s = useAssetBannersMockState();
      const { pending, status, error, fetchREQ } = useAppMutationRequest(
        async (id: string) => {
          const removed = s.value.banners.find((b) => b.id === id);
          const nextBanners = s.value.banners.filter((b) => b.id !== id);
          let nextActive = s.value.activeBannerId;
          if (nextActive === id) {
            nextActive = null;
          }
          if (removed?.imageUrl.startsWith("blob:")) {
            try {
              URL.revokeObjectURL(removed.imageUrl);
            } catch {
              /* ignore */
            }
          }
          s.value = { banners: nextBanners, activeBannerId: nextActive };
        },
        { onSuccess: onBannersChanged },
      );
      return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
    }

    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (id: string) => {
        await $api(`/assets/banners/${id}`, { method: "delete" });
      },
      { onSuccess: onBannersChanged },
    );
    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  return {
    getBook,
    updateBook,
    getPopup,
    updatePopupData,
    updatePopUpImage,
    getBanners,
    createBanner,
    updateBanner,
    setActiveBanner,
    deleteBanner,
  };
};
