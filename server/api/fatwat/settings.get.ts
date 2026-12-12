import {
  FATWAT_OBS_SETTINGS_DOC,
  FATWAT_SETTINGS_COLLECTION,
  getFatwatDb,
  mapFirebaseError,
} from "../../utils/firebaseAdmin";
import { normalizeFatwatObsDesign } from "../../../features/fatwat/types/obsDesign";

export default defineEventHandler(async () => {
  try {
    const db = getFatwatDb();
    const snap = await db
      .collection(FATWAT_SETTINGS_COLLECTION)
      .doc(FATWAT_OBS_SETTINGS_DOC)
      .get();

    const design = normalizeFatwatObsDesign(
      snap.exists ? (snap.data() as Record<string, unknown>) : null,
    );
    return { design };
  } catch (error) {
    if (error && typeof error === "object" && "statusCode" in error) throw error;
    mapFirebaseError(error);
  }
});
