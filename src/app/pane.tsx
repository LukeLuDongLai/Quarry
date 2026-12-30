"use client";

import type { ReactNode } from "react";
import { flushSync } from "react-dom";

const CLOSE = "close-pane", CONTENT = "pane-content";

/** The area on the right. It slides in, unless it is `still`: open from the start. */
export function Pane({ label, header, notice, subject, closeLabel = "Close", still, returnTo, onClose, children }: {
  label: string;
  header: ReactNode;
  /** Stays in view above the content. */
  notice?: ReactNode;
  /** What the content is about. Another subject starts at the top again. */
  subject?: string | number;
  closeLabel?: string;
  still?: boolean;
  /** Ids. The first one on the page gets the focus when the pane closes; without it, the keyboard would lose its place. */
  returnTo: string[];
  onClose: () => void;
  children: ReactNode;
}) {
  function close() {
    flushSync(onClose);
    returnTo.map((id) => document.getElementById(id)).find((element) => element)?.focus();
  }
  return (
    <aside className={still ? "pane" : "pane sliding"} aria-label={label}>
      <header>
        {header}
        <button id={CLOSE} className="text-button" onClick={close}>{closeLabel}</button>
      </header>
      {notice}
      <div key={subject} id={CONTENT} className="scroll" tabIndex={0} role="group" aria-label={`${label}, scrollable`}>{children}</div>
    </aside>
  );
}

/** For a button that disappears when it opens the pane: `show` opens it, and the focus moves to its close button. */
export function openPane(show: () => void) {
  flushSync(show);
  document.getElementById(CLOSE)?.focus();
}

/** `show` puts something in the pane. Where the areas stack, the pane is below the list, so the page goes to it. */
export function showInPane(show: () => void) {
  flushSync(show);
  const content = document.getElementById(CONTENT);
  if (!content || getComputedStyle(content).overflowY !== "visible") return;
  content.focus({ preventScroll: true });
  const passage = content.querySelector("mark");
  if (passage) passage.scrollIntoView({ block: "center" });
  else content.parentElement?.scrollIntoView();
}
