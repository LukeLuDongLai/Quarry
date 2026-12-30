import type { ReactNode } from "react";

/** The main area: a title with the page's buttons, above content that scrolls. Another title starts at the top again. */
export function PageMain({ title, besidePane, actions, message, children }: { title: string; besidePane?: boolean; actions?: ReactNode; message?: ReactNode; children: ReactNode }) {
  return (
    <main className={besidePane ? "beside-pane" : undefined}>
      <header>
        <h1>{title}</h1>
        {actions && <div className="actions">{actions}</div>}
        {message}
      </header>
      <div key={title} className="scroll" tabIndex={0} role="group" aria-label={`${title}, scrollable`}>{children}</div>
    </main>
  );
}
