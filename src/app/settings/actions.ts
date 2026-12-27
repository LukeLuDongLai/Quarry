"use server";

import { revalidatePath } from "next/cache";
import { resetAllData } from "@/core/app-data/reset.ts";
import { getAppData } from "@/core/db/client.ts";

export async function resetAction() {
  const result = resetAllData(getAppData());
  revalidatePath("/", "layout");
  return result;
}
