import {
  FATWAT_COLLECTION,
  getFatwatDb,
  mapFirebaseError,
  type FatwatEntry,
} from "../../utils/firebaseAdmin";

export default defineEventHandler(async () => {
  try {
    const db = getFatwatDb();
    const snap = await db
      .collection(FATWAT_COLLECTION)
      .orderBy("createdAt", "asc")
      .get();

    const items: FatwatEntry[] = snap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: String(data.name ?? ""),
        score: Number(data.score ?? 0),
        createdAt: Number(data.createdAt ?? 0),
      };
    });

    return { items };
  } catch (error) {
    if (error && typeof error === "object" && "statusCode" in error) throw error;
    mapFirebaseError(error);
  }
});
