import type { ExtractedProfile } from "../profile/schemas.ts";
import type { AiTask } from "./engine.ts";
import { fileNames } from "./fake.ts";

/** The extraction result for `test-fixtures/cv.pdf` and `cv.docx`, alone or together. */
export function fakeExtraction({ prompt }: AiTask<unknown>): ExtractedProfile {
  const texts = prompt.split(/^File \d+: .+$/m).slice(1);
  const pdf = texts.findIndex((text) => text.includes("TapasFinder")) + 1;
  const docx = texts.findIndex((text) => text.includes("PostgreSQL")) + 1;
  const main = pdf || docx;
  const from = (file: number, passage: string) => ({ file, passage });
  const skill = (file: number, name: string, passage = name) => ({ name, source: from(file, passage) });

  const api = "Built a REST API in Java and Spring Boot that serves telemetry from 40 warehouse robots to the operations dashboard";
  const profile: ExtractedProfile = {
    contact: [
      { label: "Name", value: "Núria Example", source: from(main, "Núria Example") },
      { label: "Email", value: "nuria@example.com", source: from(main, "nuria@example.com") },
      { label: "LinkedIn", value: "https://www.linkedin.com/in/nuria-example/", source: from(main, "LinkedIn: https://www.linkedin.com/in/nuria-example/") },
    ],
    education: [{
      degree: "BSc in Computer Engineering", institution: "Universitat Fictícia de Barcelona",
      dates: pdf ? "Sep 2020 – Jun 2024" : "2020 - 2024", ...(pdf && { details: "GPA: 3.8/4.0" }),
      source: from(main, "BSc in Computer Engineering"),
    }],
    experience: [{
      title: "Backend Intern", organisation: "Acme Robotics", dates: pdf ? "Jul 2023 – Sep 2023" : "July 2023 - September 2023",
      source: from(main, pdf ? "Backend Intern | Acme Robotics Jul 2023 – Sep 2023" : "Backend Intern, Acme Robotics, July 2023 - September 2023"),
      highlights: [{ file: main, text: api }],
    }],
    projects: [],
    publicationsAndAwards: [],
    hardSkills: [skill(main, "Java"), skill(main, "Python"), skill(main, "Docker")],
    softSkills: [],
    languages: [],
  };
  if (pdf) {
    profile.experience[0].highlights.push({ file: pdf, text: "Wrote integration tests that cut failed releases from five a month to one, working with two senior engineers" });
    profile.projects.push({
      name: "TapasFinder", dates: "Jan 2024 – May 2024", source: from(pdf, "TapasFinder Jan 2024 – May 2024"),
      highlights: [{ file: pdf, text: "Designed a React app that ranks nearby restaurants, storing reviews offline in SQLite and syncing them when the phone reconnects" }],
    });
    profile.publicationsAndAwards.push(
      { file: pdf, text: "N. Example, J. Sample. “Low-Cost Path Planning for Warehouse Robots.” Fictional Conference on Robotics, 2024" },
      { file: pdf, text: "First Prize, HackFictícia Barcelona 2023, among 45 teams" },
    );
    profile.hardSkills.push(skill(pdf, "Spring Boot", "Java (Spring Boot)"), skill(pdf, "SQLite"));
    profile.languages.push(
      { language: "English", source: from(pdf, "English"), level: "C1", levelSource: from(pdf, "English (C1)") },
      { language: "Spanish", source: from(pdf, "I speak Spanish fluently") },
    );
    profile.workAuthorisation = { text: "Right to work in Spain, EU citizen", source: from(pdf, "Right to work in Spain, EU citizen") };
  }
  if (docx) {
    profile.experience[0].highlights.push({ file: docx, text: "Moved nightly report jobs to PostgreSQL, reducing their run time from 50 minutes to 8" });
    profile.hardSkills.push(skill(docx, "PostgreSQL"), skill(docx, "Kubernetes"));
    profile.softSkills.push(skill(docx, "teamwork"));
  }
  if (fileNames(prompt).includes("passage-missing.pdf")) profile.hardSkills.push(skill(main, "COBOL", "Expert in COBOL"));
  return profile;
}
