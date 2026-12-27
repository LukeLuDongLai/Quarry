# Spike: profile extraction from my CV through the Claude CLI (RAID A4, R1)

Questions:
- A4: is the CV passage Claude returns for each extracted field verbatim text from the CV?
- R1: how long does one extraction call take, and how large is its output?

Answer: every passage was verbatim. One call took about 19 seconds.

## Run

```sh
npm install
node extract-profile.mjs <cv.pdf> <out-dir> [model] [default|lean|verbatim]   # model defaults to sonnet
```

`lean` runs the call the way the M1 design (decision 3) does: in an empty folder (`os.tmpdir()/quarry-ai/`), with `--setting-sources project --strict-mcp-config --mcp-config '{"mcpServers":{}}' --disable-slash-commands`, the rules as `--system-prompt` and only the CV on stdin. The rules and the schema are the same in both modes.

The script extracts the CV text as in the A5 spike (unpdf, lines rebuilt from pdf.js text items). It builds the profile schema in Zod and passes it to the CLI with `--json-schema`. The prompt goes on stdin; the call runs without `--bare` and with no API key in the environment. The script then validates `structured_output` with Zod. It checks every passage against the CV text twice: as an exact substring, and after normalising whitespace runs, dashes, quotes and bullets. It writes the CV text, the CLI output, the profile and the passage report to `<out-dir>`, which must be inside `data/`. None of them go into this branch.

## Result (2026-12-27, Claude Code 2.1.349, model sonnet, zod 4.6.7, unpdf 3.1.0)

One CV: PDF, 2 pages, 3,563 characters. One successful call.

| Check | Result |
| --- | --- |
| Output validates against the Zod schema | Pass, via `structured_output` |
| Passages that are an exact substring of the CV text | 49 of 49 |
| Passages that match after normalising | 49 of 49 |
| File name in each source is right | 49 of 49 |
| Wall time | 19.4 s (`duration_ms` 17,505, `num_turns` 2) |
| Output size | 3,856 output tokens; 20,572 characters on stdout |
| Context loaded | 65,329 cache-creation input tokens (see R2) |

Items extracted: 4 contact, 2 education, 1 experience, 4 projects, 26 hard skills, 0 soft skills, 0 languages. The CV has no separate soft-skill or language section.

## Findings

- **Passages do not cross line breaks.** No passage contains a line break. For 7 of the 12 highlights the text runs over two PDF lines, and Claude cited only the first line; for example, 102 of 195 characters. The passage is verbatim but partial. Possible fixes, for the M1 design: join the lines of a paragraph before the call, or let the prompt and the matcher treat a line break as a space.
- **Skill passages are short.** Each hard-skill passage is just the skill's name, for example "Python", so the median passage is 16 characters long. A skill the CV does not name would still fail the check, so it still catches invented skills.
- **The JSON Schema needs draft-07.** `z.toJSONSchema()` defaults to draft 2020-12, which the CLI rejects before calling the model: `--json-schema is not a valid JSON Schema: no schema with key or ref "https://json-schema.org/draft/2020-12/schema"`. Use `z.toJSONSchema(schema, { target: "draft-7" })`.
- **Runs.** There were three runs. The first two failed in the CLI within about a second and never reached the model: a parse crash in the script, then the schema error above. The third run is the result.

## Second run: lean setup (2026-12-27, R2)

Question: does the minimal context of the M1 design (decision 3) change the extraction? Same CV, model and rules, run with `lean`.

| Check | Default (first run) | Lean |
| --- | --- | --- |
| Output validates against the Zod schema | Pass | Pass |
| Passages that are an exact substring of the CV text | 49 of 49 | 43 of 43 |
| Input tokens (cache creation) | 65,329 | 4,309 |
| Wall time | 19.4 s | 18.1 s (`duration_ms` 17,061) |
| Output tokens | 3,856 | 3,792 |
| Contact, education, experience, projects | 4, 2, 1, 4 | 4, 2, 1, 4 |
| Hard skills | 26 | 19 |

- **The passages are as good, the highlight texts are not.** Every passage is verbatim, and the same contact, education, experience and project items are found. No passage crosses a line break, as in the first run: 8 of 13 highlights cite only their first line. A later comparison of the highlight texts with the CV found that 3 of them were reworded or cut, against 1 in the first run. The passage check did not notice. One run per setup does not show whether the lean setup caused the difference.
- **The skill count differs only in how skills are split.** 13 skills are the same in both runs. The first run split combined entries, such as "Java" and "Spring Boot"; the lean run kept them as one item, such as "Java (Spring Boot)". The 13 split skills of the first run are the 6 combined items of the lean run. The prompt does not say how to split skills, so this can change from run to run with either setup. The M1 design adds a rule for it.

## Third run: highlights as one verbatim copy (2026-12-27, A4)

Question: does Claude copy highlights in full when the text is also the passage? Pass if every highlight is complete and found in the CV. Same CV and model, run with `verbatim`: the lean setup, highlights as `{ file, text }` with no separate passage, and three added rules (passages may cross line breaks, highlights are copied in full, one hard skill per item).

| Check | Result |
| --- | --- |
| Highlights whose text is in the CV | 13 of 13 |
| Highlights that end where the CV's bullet ends | 13 of 13 |
| Passages that match after normalising | 51 of 51 (43 as an exact substring; the others cross a line break) |
| Combined hard skills split | Yes, 26 items |
| Input tokens (cache creation) | 4,359 |
| Wall time | 21.6 s |
| Output tokens | 4,388 |

Pass, so `opus` was not run. A highlight cut only at its end would still be found in the CV, so the app's check cannot catch that case; this script catches it by comparing with the CV's line ends.
