"use client";

import { useActionState, type ReactNode } from "react";

type Refusal = { message: string } | void;

/** A button that runs one server action and shows why it was refused. */
export function ActionButton({ action, primary, children }: { action: () => Promise<Refusal>; primary?: boolean; children: ReactNode }) {
  const [refusal, run, pending] = useActionState(() => action(), undefined);
  return (
    <form action={run}>
      <button className={primary ? "primary" : undefined} disabled={pending}>{children}</button>
      {refusal ? <p role="alert" className="error">{refusal.message}</p> : null}
    </form>
  );
}
