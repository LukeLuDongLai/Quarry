"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState } from "react";
import type { UploadResult } from "@/core/profile/upload.ts";
import { uploadAction } from "./actions.ts";

const LIMIT_BYTES = 10 * 1024 * 1024;

export function UploadForm() {
  const router = useRouter();
  // React clears the file input after an action, so the chosen files are kept here for a retry.
  const [files, setFiles] = useState<File[]>([]);
  const [result, submit, pending] = useActionState(async (): Promise<UploadResult> => {
    if (files.reduce((sum, file) => sum + file.size, 0) > LIMIT_BYTES)
      return { ok: false, message: "The files are larger than the limit of 10 MB in total. Nothing was sent.", retry: false };
    const form = new FormData();
    for (const file of files) form.append("files", file);
    const answer = await uploadAction(form);
    if (answer.ok) router.push("/profile?step=review");
    return answer;
  }, null);
  const failed = result && !result.ok ? result : null;

  return (
    <form action={submit}>
      <label>
        CV files (PDF or DOCX, in English, 10 MB in total)
        <input type="file" multiple accept=".pdf,.docx" disabled={pending} onChange={(event) => setFiles([...(event.target.files ?? [])])} />
      </label>
      {files.length > 0 && <p>Chosen: {files.map((file) => file.name).join(", ")}</p>}
      <button disabled={pending || files.length === 0}>{failed?.retry ? "Retry" : "Upload and extract"}</button>
      {pending ? <Progress /> : failed && <p role="alert" className="error">{failed.message}</p>}
    </form>
  );
}

function Progress() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250);
    return () => clearInterval(timer);
  }, []);
  return <p role="status">Extracting your profile... {seconds} s</p>;
}
