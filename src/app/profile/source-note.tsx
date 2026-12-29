import type { Source } from "@/core/profile/schemas.ts";
import type { CvFile } from "@/core/profile/versions.ts";

export const NOT_FOUND = <strong className="mark">Passage not found in CV</strong>;

/** Names by sha256. A repeated name gets a number, as in "CV.pdf (2)". */
export function fileLabels(files: CvFile[]): Record<string, string> {
  return Object.fromEntries(files.map(({ sha256, originalName }, i) => {
    const earlier = files.slice(0, i).filter((file) => file.originalName === originalName).length;
    return [sha256, earlier ? `${originalName} (${earlier + 1})` : originalName];
  }));
}

/** Where an item comes from. Its passage is left out when it is the item's `own` text. `name` says which part of the item it is about. */
export function SourceNote({ source, cvs, own, name }: { source: Source; cvs: { sha256: string; name: string }[]; own?: string; name?: string }) {
  if (source.kind === "me") return <p className="source">{name ? `${name}: entered by me` : "Entered by me"}</p>;
  return (
    <p className="source">
      {source.passage !== own && <span className="passage">“{source.passage}”</span>}
      <span>{cvs.find(({ sha256 }) => sha256 === source.file)?.name}</span>
      {!source.found && NOT_FOUND}
    </p>
  );
}
