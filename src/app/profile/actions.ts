"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAiEngine } from "@/core/ai/index.ts";
import { getAppData } from "@/core/db/client.ts";
import { discardDraft, getDraft, saveDraft, startEdit } from "@/core/profile/draft.ts";
import { Profile } from "@/core/profile/schemas.ts";
import { uploadCvs, type UploadResult } from "@/core/profile/upload.ts";
import { confirmDraft } from "@/core/profile/versions.ts";

export async function uploadAction(form: FormData): Promise<UploadResult> {
  const files = form.getAll("files").filter((entry) => entry instanceof File);
  const result = await uploadCvs(
    getAppData(),
    getAiEngine(),
    await Promise.all(files.map(async (file) => ({ name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) }))),
  );
  if (result.ok) revalidatePath("/profile");
  return result;
}

export async function startEditAction() {
  const result = startEdit(getAppData());
  if (!result.ok) return result;
  revalidatePath("/profile");
  redirect("/profile?step=review");
}

export async function saveDraftAction(createdAt: string, edited: unknown): Promise<{ ok: true; data: Profile } | { ok: false; message: string }> {
  const profile = Profile.safeParse(edited);
  if (!profile.success) return { ok: false, message: "The draft was not saved: a value is not allowed." };
  const result = saveDraft(getAppData(), createdAt, profile.data);
  if (!result.ok) return result;
  revalidatePath("/profile");
  return { ok: true, data: getDraft(getAppData())!.data };
}

export async function discardDraftAction() {
  discardDraft(getAppData());
  revalidatePath("/profile");
  redirect("/profile");
}

export async function confirmDraftAction(createdAt: string) {
  const result = confirmDraft(getAppData(), createdAt);
  if (!result.ok) return result;
  revalidatePath("/profile");
  redirect("/profile");
}
