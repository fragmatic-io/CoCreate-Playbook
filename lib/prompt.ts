import type { CanvasNote, CanvasSection, PromptTemplate } from "@prisma/client";
import { SECTION_DEFINITIONS, type SectionType } from "./sections";

const placeholderMap: Record<string, SectionType> = {
  problem: "PROBLEM_CONTEXT",
  constraints: "CONSTRAINTS_ASSUMPTIONS",
  examples: "EXAMPLES_TESTS",
  solution_sketches: "SOLUTION_SKETCHES",
  questions_risks: "QUESTIONS_RISKS",
  decisions_next: "DECISIONS_NEXT",
};

function formatNotes(notes: CanvasNote[]) {
  if (!notes.length) return "None provided.";
  return notes.map((note) => `- ${note.text}${note.tag ? ` (${note.tag})` : ""}`).join("\n");
}

export function summarizeSections(sections: (CanvasSection & { notes: CanvasNote[] })[]) {
  const grouped: Record<string, CanvasNote[]> = {};
  sections.forEach((section) => {
    // Only include DECIDED notes when constructing prompts.
    grouped[section.type] = (section.notes ?? []).filter((note) => note.status === "DECIDED");
  });
  return grouped;
}

export function renderPromptFromTemplate(
  template: Pick<PromptTemplate, "body">,
  options: {
    sections: (CanvasSection & { notes: CanvasNote[] })[];
    userPrompt: string;
  },
) {
  let output = template.body;
  const grouped = summarizeSections(options.sections);

  Object.entries(placeholderMap).forEach(([key, sectionType]) => {
    output = output.replaceAll(`{{${key}}}`, formatNotes(grouped[sectionType] ?? []));
  });

  output = output.replaceAll("{{user_prompt}}", options.userPrompt || "No additional instructions.");
  return output;
}

export const sectionLabels = SECTION_DEFINITIONS.reduce<Record<SectionType, string>>((acc, cur) => {
  acc[cur.type] = cur.title;
  return acc;
}, {} as Record<SectionType, string>);
