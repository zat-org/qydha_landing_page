import {
  FATWAT_OBS_SETTINGS_DOC,
  FATWAT_SETTINGS_COLLECTION,
  getFatwatDb,
  mapFirebaseError,
} from "../../utils/firebaseAdmin";
import { requireFatwatManage } from "../../utils/requireFatwatManage";
import { normalizeFatwatObsDesign } from "../../../features/fatwat/types/obsDesign";

export default defineEventHandler(async (event) => {
  await requireFatwatManage(event);

  const body = await readBody<{ design?: Record<string, unknown> }>(event);
  const design = normalizeFatwatObsDesign(body?.design);

  try {
    const db = getFatwatDb();
    await db
      .collection(FATWAT_SETTINGS_COLLECTION)
      .doc(FATWAT_OBS_SETTINGS_DOC)
      .set({ ...design, updatedAt: Date.now() }, { merge: true });

    return { design };
  } catch (error) {
    if (error && typeof error === "object" && "statusCode" in error) throw error;
    mapFirebaseError(error);
  }
});
