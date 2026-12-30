import type { AiEngine, AiResult } from "../ai/engine.ts";
import { extractedProfileSchema, type Profile } from "./schemas.ts";
import { toProfile, type CvFileText } from "./sources.ts";

/** The wording tested in the extraction-rules spike (RAID A6, A7). Run the smoke check after changing it. */
const SYSTEM = `Extract one candidate profile from the CVs the user sends.

Rules:
- Every item has a source: "file" is the number of the CV file, and "passage" is the shortest span of that file's text that supports the item.
- Copy each passage exactly, character for character: same spelling, punctuation, symbols and case. Do not paraphrase, shorten with "...", or join text that is not next to each other.
- A line break inside a sentence is only page layout. A passage may cross it: write a space there.
- Extract only what the CVs state. Leave a list empty if the CVs have nothing for it.
- Combine all files into one profile. List an item that several files share once, with the fullest wording and the file that wording is in. Highlights are items too: a job in two files is listed once, with the different highlights of both, each with its own file.
- A highlight, publication or award is one bullet or sentence, copied in full from its first word to its last, however many lines it covers. Its "text" is that exact copy, without the bullet symbol. Never shorten, reword or drop a part of it.
- List each publication and each award as a separate entry in "publicationsAndAwards".
- Put a GPA or honours in the "details" of its education entry.
- Take hard skills from the whole CV, projects and experience included, and list each skill once.
- List one hard skill per item. A combined entry such as "Java (Spring Boot)" becomes "Java" and "Spring Boot", each with the same passage.
- Give a language a "level" and "levelSource" only when the CV states the level as one of none, A2, B1, B2, C1, native. If it uses other words, such as "fluent", leave both out. Never convert words into a level.
- Set "workAuthorisation" only when a CV states it, copied as written.`;

/** One call to Claude over all files, checked against their text. */
export async function extractProfile(engine: AiEngine, files: CvFileText[]): Promise<AiResult<Profile>> {
  const result = await engine.run({
    name: "extract-profile",
    model: "sonnet",
    system: SYSTEM,
    prompt: files.map(({ name, text }, i) => `File ${i + 1}: ${name}\n<cv>\n${text}\n</cv>`).join("\n\n"),
    schema: extractedProfileSchema(files.length),
  });
  return result.ok ? { ...result, value: toProfile(result.value, files) } : result;
}
