import {
  FATWAT_COLLECTION,
  getFatwatDb,
  mapFirebaseError,
} from "../../utils/firebaseAdmin";
import { requireFatwatManage } from "../../utils/requireFatwatManage";

export default defineEventHandler(async (event) => {
  await requireFatwatManage(event);

  const id = getRouterParam(event, "id");
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: "Missing id" });
  }

  try {
    const db = getFatwatDb();
    const ref = db.collection(FATWAT_COLLECTION).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      throw createError({ statusCode: 404, statusMessage: "Not found" });
    }

    await ref.delete();
    return { ok: true, id };
  } catch (error) {
    if (error && typeof error === "object" && "statusCode" in error) throw error;
    mapFirebaseError(error);
  }
});
