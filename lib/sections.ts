import { prisma } from "./db";

export const SECTION_DEFINITIONS = [
  {
    type: "PROBLEM_CONTEXT",
    title: "Problem & Context",
    description: "Capture the high-level challenge and the environment you are working in.",
  },
  {
    type: "CONSTRAINTS_ASSUMPTIONS",
    title: "Constraints & Assumptions",
    description: "What boundaries, non-negotiables, and assumptions shape the work?",
  },
  {
    type: "EXAMPLES_TESTS",
    title: "Examples & Test Cases",
    description: "Concrete examples, edge cases, and test ideas.",
  },
  {
    type: "SOLUTION_SKETCHES",
    title: "Solution Sketches",
    description: "Rough proposals, architecture notes, or possible approaches.",
  },
  {
    type: "QUESTIONS_RISKS",
    title: "Open Questions & Risks",
    description: "Unknowns, concerns, and decisions that could fail.",
  },
  {
    type: "DECISIONS_NEXT",
    title: "Decisions & Next Steps",
    description: "Commitments made and the upcoming actions.",
  },
] as const;

export type SectionType = (typeof SECTION_DEFINITIONS)[number]["type"];
export type NoteStatus = "OPEN" | "DECIDED" | "INFO" | "OUT_OF_SCOPE";

export async function ensureDefaultSections(projectId?: string | null) {
  // Defensive: skip if the caller failed to provide a projectId to avoid Prisma validation errors.
  if (!projectId || typeof projectId !== "string") {
    return;
  }

  await Promise.all(
    SECTION_DEFINITIONS.map((section, index) =>
      prisma.canvasSection.upsert({
        where: { projectId_type: { projectId, type: section.type } },
        update: { orderIndex: index },
        create: { projectId, type: section.type, orderIndex: index },
      }),
    ),
  );
}
