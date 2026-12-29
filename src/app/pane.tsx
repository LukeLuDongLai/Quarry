"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** The area on the right. It slides in, unless it is `still`: open from the start. */
export function Pane({ label, header, notice, closeLabel = "Close", still, onClose, children }: {
  label: string;
  header: ReactNode;
  /** Stays in view above the content. */
  notice?: ReactNode;
  closeLabel?: string;
  still?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  // Without this, closing the pane with the keyboard would lose the place in the list.
  const opener = useRef<Element>(null);
  useEffect(() => {
    opener.current = document.activeElement;
    return () => { if (opener.current instanceof HTMLElement) opener.current.focus(); };
  }, []);
  return (
    <aside className={still ? "pane" : "pane sliding"} aria-label={label}>
      <header>
        {header}
        <button className="text-button" onClick={onClose}>{closeLabel}</button>
      </header>
      {notice}
      <div className="scroll" tabIndex={0} role="group" aria-label={`${label}, scrollable`}>{children}</div>
    </aside>
  );
}
