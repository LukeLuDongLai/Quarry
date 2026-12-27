import type { Source } from "@/core/profile/schemas.ts";
import type { CvFile } from "@/core/profile/versions.ts";

/** Names by sha256. A repeated name gets a number, as in "CV.pdf (2)". */
export function fileLabels(files: CvFile[]): Record<string, string> {
  return Object.fromEntries(files.map(({ sha256, originalName }, i) => {
    const earlier = files.slice(0, i).filter((file) => file.originalName === originalName).length;
    return [sha256, earlier ? `${originalName} (${earlier + 1})` : originalName];
  }));
}

export function SourceNote({ source, labels, title = "Source" }: { source: Source; labels: Record<string, string>; title?: string }) {
  if (source.kind === "me") return <p className="source">{title}: entered by me</p>;
  return (
    <p className="source">
      {title}: “{source.passage}” in {labels[source.file]}
      {!source.found && <strong className="mark"> passage not found in CV</strong>}
    </p>
  );
}
