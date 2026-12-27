import { expect, test } from "vitest";
import { diffProfiles } from "./diff.ts";
import type { Profile } from "./schemas.ts";

const cv = (passage: string) => ({ kind: "cv" as const, file: "a1", passage, found: true });
const me = { kind: "me" as const };

/** Version 1 of the example in design decision 6. */
const version1 = (): Profile => ({
  schemaVersion: 1,
  contact: [], education: [], projects: [], publicationsAndAwards: [], softSkills: [],
  experience: [{
    id: "e1", title: "Backend Intern", organisation: "Acme", dates: "Jul 2022 – Sep 2022", source: cv("Backend Intern | Acme Jul 2022 – Sep 2022"),
    highlights: [{ id: "h1", text: "Built a REST API", source: cv("Built a REST API") }, { id: "h2", text: "Wrote tests", source: cv("Wrote tests") }],
  }],
  hardSkills: [{ id: "s1", name: "teamwork", source: cv("teamwork") }],
  languages: [{ id: "l1", language: "Spanish", source: cv("Spanish") }],
});
function changed(change: (profile: Profile) => void) {
  const before = version1(), after = version1();
  change(after);
  const changes = diffProfiles(before, after);
  expect(before).toEqual(version1());
  return changes;
}

test("equal profiles have no differences", () => {
  expect(changed(() => {})).toEqual([]);
});

test("the design example: one edited highlight and one added level", () => {
  expect(changed((p) => {
    p.experience[0].highlights[0] = { id: "h1", text: "Built a REST API used by 3 teams", source: me };
    p.languages[0] = { ...p.languages[0], level: "B2", levelSource: me };
  })).toEqual([
    { section: "Experience highlight", kind: "changed", fields: [
      { field: "text", before: "Built a REST API", after: "Built a REST API used by 3 teams" },
      { field: "source", before: "from the CV", after: "entered by me" },
    ], item: "Built a REST API used by 3 teams" },
    { section: "Language", kind: "changed", fields: [
      { field: "level", before: undefined, after: "B2" },
      { field: "level source", before: undefined, after: "entered by me" },
    ], item: "Spanish" },
  ]);
});

test("added and removed items", () => {
  expect(changed((p) => {
    p.experience[0].highlights.pop();
    p.publicationsAndAwards.push({ id: "p1", text: "First Prize", source: me });
  })).toMatchObject([
    { section: "Experience highlight", kind: "removed", item: "Wrote tests" },
    { section: "Publication or award", kind: "added", item: "First Prize" },
  ]);
});

test("a moved skill leaves one list and joins the other", () => {
  expect(changed((p) => p.softSkills.push(p.hardSkills.pop()!))).toMatchObject([
    { section: "Hard skill", kind: "removed", item: "teamwork" },
    { section: "Soft skill", kind: "added", item: "teamwork" },
  ]);
});

test("details are compared field by field", () => {
  expect(changed((p) => { p.salaryFloor = 32000; p.careerGapNotes = "Moved country"; })).toMatchObject([
    { section: "Salary floor", kind: "added", item: "32000" },
    { section: "Career gap notes", kind: "added", item: "Moved country" },
  ]);
  const before = { ...version1(), salaryFloor: 30000 };
  expect(diffProfiles(before, { ...before, salaryFloor: 32000 })).toEqual([
    { section: "Salary floor", kind: "changed", item: "32000", fields: [{ field: "value", before: "30000", after: "32000" }] },
  ]);
});
