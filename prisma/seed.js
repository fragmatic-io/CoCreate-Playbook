/* eslint-disable */
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

async function main() {
  const primaryModel = await prisma.modelConfig.upsert({
    where: { id: "model-primary" },
    update: {
      label: "OpenAI GPT-5.1",
      modelId: "openai/gpt-5.1",
      role: "PRIMARY",
      isActive: true,
    },
    create: {
      id: "model-primary",
      label: "OpenAI GPT-5.1",
      modelId: "openai/gpt-5.1",
      role: "PRIMARY",
      isActive: true,
    },
  });

  const gemini = await prisma.modelConfig.upsert({
    where: { id: "model-gemini" },
    update: {
      label: "Gemini 3 Pro Preview",
      modelId: "google/gemini-3-pro-preview",
      role: "SECONDARY",
      isActive: true,
    },
    create: {
      id: "model-gemini",
      label: "Gemini 3 Pro Preview",
      modelId: "google/gemini-3-pro-preview",
      role: "SECONDARY",
      isActive: true,
    },
  });

  const kimi = await prisma.modelConfig.upsert({
    where: { id: "model-kimi" },
    update: {
      label: "Kimi K2",
      modelId: "moonshotai/kimi-k2",
      role: "SECONDARY",
      isActive: true,
    },
    create: {
      id: "model-kimi",
      label: "Kimi K2",
      modelId: "moonshotai/kimi-k2",
      role: "SECONDARY",
      isActive: true,
    },
  });

  const project = await prisma.project.upsert({
    where: { id: "project-sample" },
    update: { name: "Sample Playbook", description: "Kickstart your first canvas", primaryModelId: primaryModel.id },
    create: {
      id: "project-sample",
      name: "Sample Playbook",
      description: "Kickstart your first canvas",
      primaryModelId: primaryModel.id,
    },
  });

  const sections = [
    { id: "section-problem", type: "PROBLEM_CONTEXT", orderIndex: 0 },
    { id: "section-constraints", type: "CONSTRAINTS_ASSUMPTIONS", orderIndex: 1 },
    { id: "section-examples", type: "EXAMPLES_TESTS", orderIndex: 2 },
    { id: "section-solutions", type: "SOLUTION_SKETCHES", orderIndex: 3 },
    { id: "section-questions", type: "QUESTIONS_RISKS", orderIndex: 4 },
    { id: "section-decisions", type: "DECISIONS_NEXT", orderIndex: 5 },
  ];

  await Promise.all(
    sections.map((section) =>
      prisma.canvasSection.upsert({
        where: { id: section.id },
        update: { projectId: project.id, type: section.type, orderIndex: section.orderIndex },
        create: { ...section, projectId: project.id },
      }),
    ),
  );

  const templates = [
    {
      id: "template-plan-baseline",
      name: "Baseline – Plan",
      category: "PLAN",
      body:
        "You are a senior engineer. Given the following context, produce code-ready guidance.\\nProblem: {{problem}}\\nConstraints: {{constraints}}\\nExamples: {{examples}}\\nSolution sketches: {{solution_sketches}}\\nOpen questions & risks: {{questions_risks}}\\nDecisions: {{decisions_next}}\\nUser prompt: {{user_prompt}}",
      isDefaultForCategory: true,
    },
    {
      id: "template-architecture-baseline",
      name: "Baseline – Architecture",
      category: "ARCHITECTURE",
      body:
        "You are an architect. Propose architecture and component responsibilities.\\nProblem: {{problem}}\\nConstraints: {{constraints}}\\nExamples: {{examples}}\\nSolution sketches: {{solution_sketches}}\\nOpen questions & risks: {{questions_risks}}\\nDecisions: {{decisions_next}}\\nUser prompt: {{user_prompt}}",
      isDefaultForCategory: true,
    },
    {
      id: "template-tests-baseline",
      name: "Baseline – Tests",
      category: "TESTS",
      body:
        "Generate focused tests. Context: {{problem}}\\nConstraints: {{constraints}}\\nExamples/tests: {{examples}}\\nSolution sketches: {{solution_sketches}}\\nRisks: {{questions_risks}}\\nDecisions: {{decisions_next}}\\nUser prompt: {{user_prompt}}",
      isDefaultForCategory: true,
    },
    {
      id: "template-critique",
      name: "Baseline – Critique",
      category: "CRITIQUE",
      body:
        "You are a critical reviewer. Analyze the proposal. Problem: {{problem}}\\nConstraints: {{constraints}}\\nSolution sketches: {{solution_sketches}}\\nQuestions & risks: {{questions_risks}}\\nDecisions: {{decisions_next}}\\nUser prompt: {{user_prompt}}",
      isDefaultForCategory: true,
    },
    {
      id: "template-general",
      name: "Baseline – General",
      category: "GENERAL",
      body:
        "Summarize and assist. Problem: {{problem}}\\nConstraints: {{constraints}}\\nExamples: {{examples}}\\nSolution sketches: {{solution_sketches}}\\nOpen questions: {{questions_risks}}\\nDecisions/next: {{decisions_next}}\\nUser prompt: {{user_prompt}}",
      isDefaultForCategory: true,
    },
  ];

  await Promise.all(
    templates.map((template) =>
      prisma.promptTemplate.upsert({
        where: { id: template.id },
        update: template,
        create: template,
      }),
    ),
  );

  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
