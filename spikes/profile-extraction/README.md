# Spike: profile extraction from my CV through the Claude CLI (RAID A4, R1)

Questions:
- A4: is the CV passage Claude returns for each extracted field verbatim text from the CV?
- R1: how long does one extraction call take, and how large is its output?

Answer: every passage was verbatim. One call took about 19 seconds.

## Run

```sh
npm install
node extract-profile.mjs <cv.pdf> <out-dir> [model]   # model defaults to sonnet
```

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
