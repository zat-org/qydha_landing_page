import type { CategoryCreate, ICategory } from "~/models/influncerCode";
import { useAppQuery } from "~/composables/query/useAppQuery";
import { useAppMutationRequest } from "~/composables/query/useAppMutation";
import { safeMutate } from "~/composables/query/safeMutate";
import { invalidateAppQueries } from "~/composables/query/queryClient";
import { appKeys } from "~/composables/queryKeys";

export const useCategory = () => {
  const { $api } = useNuxtApp();

  const onCategoriesChanged = () => invalidateAppQueries(appKeys.categories);

  const getAllCategory = () =>
    useAppQuery<ICategory[]>({
      queryKey: appKeys.categories,
      queryFn: () => $api("/influencer-codes-categories/"),
    });

  const addCategory = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (newCat: CategoryCreate) => {
        await $api("/influencer-codes-categories/", {
          method: "POST",
          body: newCat,
        });
      },
      { onSuccess: onCategoriesChanged },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const deleteCategory = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (catId: string) => {
        await $api(`/influencer-codes-categories/${catId}`, {
          method: "DELETE",
        });
      },
      { onSuccess: onCategoriesChanged },
    );

    return { pending, status, error, fetchREQ: safeMutate(fetchREQ) };
  };

  const updateCategory = () => {
    const { pending, status, error, fetchREQ } = useAppMutationRequest(
      async (vars: { body: CategoryCreate; catId: string }) => {
        await $api(`/influencer-codes-categories/${vars.catId}`, {
          method: "PUT",
          body: vars.body,
        });
      },
      { onSuccess: onCategoriesChanged },
    );
    const run = safeMutate(fetchREQ);

    return {
      pending,
      status,
      error,
      fetchREQ: (body: CategoryCreate, catId: string) => run({ body, catId }),
    };
  };

  /** @deprecated Use getAllCategory */
  const getAllcategory = getAllCategory;
  /** @deprecated Use addCategory */
  const AddCategry = addCategory;
  /** @deprecated Use deleteCategory */
  const deleteCategry = deleteCategory;
  /** @deprecated Use updateCategory */
  const updateCategry = updateCategory;

  return {
    getAllCategory,
    addCategory,
    deleteCategory,
    updateCategory,
    getAllcategory,
    AddCategry,
    deleteCategry,
    updateCategry,
  };
};
