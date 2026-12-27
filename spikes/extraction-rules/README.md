# Spike: extraction rules and several CVs in one call (RAID A6, A7)

Questions:
- A6: does Claude follow the M1 extraction rules that earlier spikes did not test?
- A7: given two CVs in one call, does Claude list a shared item once and keep the different highlights of each?

Answer: yes to both, in 3 of 3 runs.

## Run

```sh
npm install
node extract.mjs <run-name>         # one real call, then the checks
node extract.mjs <run-name> check   # only the checks, on a saved run
```

The call uses the CLI setup of the M1 design (decision 3), its schema and rules (decision 6), and model sonnet. The checks were written before the first run and not changed after it. Passages are matched as whole words, as in decision 6.

## Result (2026-12-27, Claude Code 2.1.349, Node v24.22.3, zod 4.6.7)

The same prompt and CVs were used in every run.

| | Run 1 | Run 2 | Run 3 |
| --- | --- | --- | --- |
| Checks passed | 20 of 20 | 20 of 20 | 20 of 20 |
| Passages found in their file | 32 of 32 | 32 of 32 | 32 of 32 |
| Wall time | 8.8 s | 14.1 s | 8.5 s |
| Input tokens | 4,495 | 4,495 | 4,495 |
| Output tokens | 1,612 | 2,589 | 1,612 |

## Limits

- The CVs are made up, short and in English. They are stored as text in the form the extractors return; no PDF or DOCX file was read.
- The highlight both CVs share has the same wording in both. Two wordings of one highlight were not tested.
- The rules in `extract.mjs` say more than the prompt list in decision 6: how to combine files, where a GPA goes, and that words such as "fluent" never become a level. The result holds for this full wording.
