"use client";

import { useEffect, useRef, useState } from "react";
import type { Source } from "@/core/profile/schemas.ts";
import type { PassageRange } from "@/core/profile/sources.ts";
import { Pane } from "../pane.tsx";
import { SourceNote } from "./source-note.tsx";

/** The text of the CV files, and where the passage of each item is in it, by item id. */
export type CvTexts = { cvs: { sha256: string; name: string; text: string }[]; ranges: Record<string, PassageRange> };
export type Chosen = { id: string; source: Source };

export function CvPane({ cvs, ranges, chosen, still, onClose }: CvTexts & { chosen?: Chosen; still?: boolean; onClose: () => void }) {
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
  useEffect(() => { mark.current?.scrollIntoView({ block: "center" }); }, [chosen, file]);

  const tabs = (
    <div className="tabs" role="group" aria-label="CV files">
      {cvs.map(({ sha256, name }) => <button key={sha256} aria-pressed={sha256 === file} onClick={() => setFile(sha256)}>{name}</button>)}
    </div>
  );
  return (
    <Pane label="CV" header={tabs} notice={chosen && !ranges[chosen.id] && <SourceNote source={chosen.source} cvs={cvs} />} closeLabel="Hide CV" still={still} onClose={onClose}>
      <div className="quote">
        {range ? <>{text.slice(0, range.start)}<mark ref={mark}>{text.slice(range.start, range.end)}</mark>{text.slice(range.end)}</> : text}
      </div>
    </Pane>
  );
}
