"use client";

import { useActionState, useRef } from "react";
import { resetAction } from "./actions.ts";

export function ResetDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [result, reset, pending] = useActionState(async () => {
    const answer = await resetAction();
    dialog.current?.close();
    return answer;
  }, null);

  return (
    <>
      <button className="danger" onClick={() => dialog.current?.showModal()}>Delete all data...</button>
      <dialog ref={dialog} aria-labelledby="reset-title">
        <h2 id="reset-title">Delete all data?</h2>
        <p>This deletes every profile version, the draft, the uploaded CV files and every job. It cannot be undone.</p>
        <form action={reset}>
          <div className="actions">
            <button type="button" autoFocus onClick={() => dialog.current?.close()}>Cancel</button>
            <button className="danger" disabled={pending}>Delete everything</button>
          </div>
        </form>
      </dialog>
      {result && (result.ok ? <p role="status">All data was deleted.</p> : <p role="alert" className="error">{result.message}</p>)}
    </>
  );
}
