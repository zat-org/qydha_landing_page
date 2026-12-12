import {
  FATWAT_COLLECTION,
  getFatwatDb,
  mapFirebaseError,
  type FatwatEntry,
} from "../../utils/firebaseAdmin";
import { requireFatwatManage } from "../../utils/requireFatwatManage";

export default defineEventHandler(async (event) => {
  await requireFatwatManage(event);

  const id = getRouterParam(event, "id");
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: "Missing id" });
  }

  const body = await readBody<{
    delta?: number;
    score?: number;
    name?: string;
  }>(event);

  try {
    const db = getFatwatDb();
    const ref = db.collection(FATWAT_COLLECTION).doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      throw createError({ statusCode: 404, statusMessage: "Not found" });
    }

    const current = snap.data() ?? {};
    const currentName = String(current.name ?? "");
    const currentScore = Number(current.score ?? 0);

    const hasName = typeof body?.name === "string";
    const hasScore =
      typeof body?.score === "number" && Number.isFinite(body.score);
    const hasDelta =
      typeof body?.delta === "number" && Number.isFinite(body.delta);

    if (!hasName && !hasScore && !hasDelta) {
      throw createError({
        statusCode: 400,
        statusMessage: "Provide name, score, or delta",
      });
    }

    const patch: { name?: string; score?: number } = {};

    if (hasName) {
      const nextName = String(body!.name).trim();
      if (!nextName) {
        throw createError({
          statusCode: 400,
          statusMessage: "Name cannot be empty",
        });
      }
      patch.name = nextName;
    }

    if (hasScore) {
      patch.score = Math.max(0, Math.floor(body!.score!));
    } else if (hasDelta) {
      patch.score = Math.max(0, currentScore + Math.trunc(body!.delta!));
    }

    await ref.update(patch);

    const item: FatwatEntry = {
      id,
      name: patch.name ?? currentName,
      score: patch.score ?? currentScore,
      createdAt: Number(current.createdAt ?? 0),
    };
    return { item };
  } catch (error) {
    if (error && typeof error === "object" && "statusCode" in error) throw error;
    mapFirebaseError(error);
  }
});
