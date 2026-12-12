import {
  FATWAT_COLLECTION,
  getFatwatDb,
  mapFirebaseError,
  type FatwatEntry,
} from "../../utils/firebaseAdmin";
import { requireFatwatManage } from "../../utils/requireFatwatManage";

export default defineEventHandler(async (event) => {
  await requireFatwatManage(event);

  const body = await readBody<{ name?: string }>(event);
  const name = String(body?.name ?? "").trim();
  if (!name) {
    throw createError({ statusCode: 400, statusMessage: "Name is required" });
  }

  const createdAt = Date.now();
  const payload = { name, score: 0, createdAt };
  try {
    const db = getFatwatDb();
    const ref = await db.collection(FATWAT_COLLECTION).add(payload);
    const item: FatwatEntry = { id: ref.id, ...payload };
    return { item };
  } catch (error) {
    if (error && typeof error === "object" && "statusCode" in error)
      throw error;
    mapFirebaseError(error);
  }
});
