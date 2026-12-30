import { expect, test } from "vitest";
import { fingerprint } from "./fingerprint.ts";

const of = (title: string, company = "Acme", location = "Barcelona") => fingerprint({ company, title, location });

test("joins the normalised company, title and location", () => {
  expect(of("Front-End  Engineer, II ", "ACME, S.L.", "Barcelona (Spain)")).toBe("acme s l|front end engineer ii|barcelona spain");
});

test.each([
  ["case", "Software Engineer", "SOFTWARE engineer"],
  ["punctuation", "Front-End Engineer", "Front End Engineer"],
  ["trailing punctuation and spaces", "Software Engineer", "  Software   Engineer. "],
  ["a bar or another symbol", "Engineer | Backend", "Engineer Backend"],
  ["composed and decomposed accents", "Atenci\u00f3n", "Atencio\u0301n"],
])("the same job despite %s", (_, a, b) => {
  expect(of(a)).toBe(of(b));
});

test.each([
  ["an accent", "Atención", "Atencion"],
  ["the level", "Software Engineer I", "Software Engineer II"],
  ["the seniority", "Junior Engineer", "Senior Engineer"],
  ["C and C++", "C Engineer", "C++ Engineer"],
  ["C++ and C#", "C++ Engineer", "C# Engineer"],
])("another job because of %s", (_, a, b) => {
  expect(of(a)).not.toBe(of(b));
});

test("words do not move between company and title", () => {
  expect(of("Backend", "Acme Data")).not.toBe(of("Data Backend", "Acme"));
});
