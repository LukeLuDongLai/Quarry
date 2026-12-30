"use client";

import { useEffect, useRef, useState } from "react";
import type { Source } from "@/core/profile/schemas.ts";
import type { PassageRange } from "@/core/profile/sources.ts";
import { openPane, Pane } from "../pane.tsx";
import { SourceNote } from "./source-note.tsx";

/** The text of the CV files, and where the passage of each item is in it, by item id. */
export type CvTexts = { cvs: { sha256: string; name: string; text: string }[]; ranges: Record<string, PassageRange> };
export type Chosen = { id: string; source: Source };

const SHOW_CV = "show-cv";

export function ShowCv({ onShow }: { onShow: () => void }) {
  return <button id={SHOW_CV} onClick={() => openPane(onShow)}>Show CV</button>;
}

export function CvPane({ cvs, ranges, chosen, still, returnTo = [], onClose }: CvTexts & { chosen?: Chosen; still?: boolean; returnTo?: string[]; onClose: () => void }) {
  const fileOf = (item?: Chosen) => (item?.source.kind === "cv" ? item.source.file : undefined);
  const [file, setFile] = useState(fileOf(chosen) ?? cvs[0]?.sha256);
  // Every choice, also of the same item, goes back to the item's own file.
  const [last, setLast] = useState(chosen);
  if (chosen !== last) {
    setLast(chosen);
    setFile(fileOf(chosen) ?? file);
  }
  const text = cvs.find(({ sha256 }) => sha256 === file)?.text ?? "";
  const range = chosen && fileOf(chosen) === file ? ranges[chosen.id] : undefined;
  const mark = useRef<HTMLElement>(null);
  // Scrolls only the pane: scrolling the page could move the field I am in out of view.
  useEffect(() => {
    const area = mark.current?.closest(".scroll");
    if (!mark.current || !area) return;
    const passage = mark.current.getBoundingClientRect();
    area.scrollTop += passage.top - area.getBoundingClientRect().top - (area.clientHeight - passage.height) / 2;
  }, [chosen, file]);

  const tabs = (
    <div className="tabs" role="group" aria-label="CV files">
      {cvs.map(({ sha256, name }) => <button key={sha256} aria-pressed={sha256 === file} onClick={() => setFile(sha256)}>{name}</button>)}
    </div>
  );
  return (
    <Pane label="CV" header={tabs} notice={chosen && !ranges[chosen.id] && <SourceNote source={chosen.source} cvs={cvs} />} subject={file} closeLabel="Hide CV" still={still} returnTo={[...returnTo, SHOW_CV]} onClose={onClose}>
      <div className="quote">
        {range ? <>{text.slice(0, range.start)}<mark ref={mark}>{text.slice(range.start, range.end)}</mark>{text.slice(range.end)}</> : text}
      </div>
    </Pane>
  );
}
