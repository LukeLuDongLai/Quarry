/** Two jobs with the same fingerprint are the same job. Accents, level words, "+" and "#" count. */
export function fingerprint(job: { company: string; title: string; location: string }): string {
  return [job.company, job.title, job.location].map(normalise).join("|");
}

function normalise(part: string): string {
  return part.normalize("NFC").toLowerCase().replace(/(?![+#])[\p{P}\p{S}]/gu, " ").replace(/\s+/g, " ").trim();
}
