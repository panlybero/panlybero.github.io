import { z } from "zod";
import { CommonSchemas } from "@a2ui/web_core/v1_0";
import { basicCatalog } from "@a2ui/web_core/catalogs/basic/v1";

export const MONOGRAPH_CATALOG_ID =
  "https://plympe.com/a2ui/catalogs/monograph/v1/catalog.json";

export const MONOGRAPH_BASIC_COMPONENTS = [
  "Column",
  "Row",
  "Divider",
  "Tabs",
  "Text",
  "Button",
] as const;

export const SectionHeaderApi = {
  name: "SectionHeader" as const,
  schema: z
    .object({
      kicker: CommonSchemas.DynamicString.optional().describe(
        "Short uppercase category kicker (e.g. 'NEUROSYMBOLIC AI · 2026').",
      ),
      title: CommonSchemas.DynamicString.describe(
        "Primary serif heading for the page or section.",
      ),
      subtitle: CommonSchemas.DynamicString.optional().describe(
        "Optional concise one-sentence framing lead below the title.",
      ),
    })
    .describe("Editorial section header with kicker, serif title, and optional lead."),
};

export const EditorialProseApi = {
  name: "EditorialProse" as const,
  schema: z
    .object({
      markdown: CommonSchemas.DynamicString.describe(
        "Rich academic prose in Markdown with KaTeX math. Keep inline $...$ to short atomic symbols; put multi-term equations or fractions in display blocks ($$...$$).",
      ),
      marginalia: CommonSchemas.DynamicString.optional().describe(
        "Optional short 1-2 line side note rendered in the left margin.",
      ),
    })
    .describe("Academic prose block supporting Markdown, KaTeX equations, and optional marginalia."),
};

export const MetricStripApi = {
  name: "MetricStrip" as const,
  schema: z
    .object({
      items: z
        .array(
          z.object({
            value: CommonSchemas.DynamicString.describe("Headline stat value (e.g. '8.8%', '100x', '16')."),
            label: CommonSchemas.DynamicString.describe("Concise label describing the metric."),
            note: CommonSchemas.DynamicString.optional().describe("Optional context or paper reference."),
          }),
        )
        .min(1)
        .max(4)
        .describe("1 to 4 key quantitative takeaways displayed in a horizontal editorial strip."),
    })
    .describe("Horizontal strip of high-signal quantitative callouts or research highlights."),
};

export const PaperCardApi = {
  name: "PaperCard" as const,
  schema: z
    .object({
      paperId: CommonSchemas.DynamicString.describe(
        "Canonical paper ID from the publication catalog (e.g. 'cassandra-2026', 'egp-2026', 'act-to-ground-2025'). Never invent an ID.",
      ),
      highlightNote: CommonSchemas.DynamicString.optional().describe(
        "Optional agent-written 1-2 sentence explanation of why this paper is relevant to the visitor's query.",
      ),
      showAbstract: CommonSchemas.DynamicBoolean.optional().describe(
        "Whether to expand the paper abstract by default.",
      ),
      compact: CommonSchemas.DynamicBoolean.optional().describe(
        "Use compact row styling when listing multiple papers.",
      ),
    })
    .describe(
      "Grounded publication card resolved from canonical metadata by paperId, with PDF/Code/BibTeX links and interactive Deep Dive & Figures buttons.",
    ),
};

export const PaperCollectionApi = {
  name: "PaperCollection" as const,
  schema: z
    .object({
      heading: CommonSchemas.DynamicString.optional().describe(
        "Optional section label above the publication list.",
      ),
      paperIds: z
        .array(CommonSchemas.DynamicString)
        .min(1)
        .describe("Ordered list of canonical paper IDs from the publication catalog."),
      compact: CommonSchemas.DynamicBoolean.optional().describe(
        "Render compact bibliography entries (default true).",
      ),
    })
    .describe("Curated collection of verified publications rendered from canonical paper IDs."),
};

export const FigurePlateApi = {
  name: "FigurePlate" as const,
  schema: z
    .object({
      figureId: CommonSchemas.DynamicString.describe(
        "Canonical figure ID returned by get_paper_figures or search_figures (e.g. 'cassandra-2026-fig-1'). Never invent an ID.",
      ),
      commentary: CommonSchemas.DynamicString.optional().describe(
        "Optional tailored explanation connecting this figure directly to the visitor's question.",
      ),
      showOriginalCaption: CommonSchemas.DynamicBoolean.optional().describe(
        "Whether to display the verbatim caption from the paper (default true).",
      ),
    })
    .describe(
      "Archival figure plate displaying a real extracted paper figure with click-to-zoom lightbox, caption, and an interactive Explain Figure action.",
    ),
};

export const ComparisonTableApi = {
  name: "ComparisonTable" as const,
  schema: z
    .object({
      title: CommonSchemas.DynamicString.optional().describe("Optional table heading."),
      columns: z
        .array(CommonSchemas.DynamicString)
        .min(2)
        .describe("Column headers (e.g. ['Method', 'Supervision', 'Core Mechanism', 'Benchmarks'])."),
      rows: z
        .array(z.array(CommonSchemas.DynamicString))
        .min(1)
        .describe("Matrix of cell strings (supports inline Markdown/KaTeX). Each row matches columns length."),
      caption: CommonSchemas.DynamicString.optional().describe("Optional editorial footnote below the table."),
    })
    .describe("Structured comparison table for contrasting papers, methods, or results."),
};

export const TimelineApi = {
  name: "Timeline" as const,
  schema: z
    .object({
      heading: CommonSchemas.DynamicString.optional().describe("Optional timeline section heading."),
      items: z
        .array(
          z.object({
            period: CommonSchemas.DynamicString.describe("Date span (e.g. '2026 – Present', '2019 – 2026')."),
            title: CommonSchemas.DynamicString.describe("Role, degree, or milestone title."),
            subtitle: CommonSchemas.DynamicString.optional().describe("Organization or institution name."),
            location: CommonSchemas.DynamicString.optional().describe("City / location."),
            summary: CommonSchemas.DynamicString.optional().describe("Concise summary sentence."),
            bullets: z.array(CommonSchemas.DynamicString).optional().describe("Optional bullet highlights."),
          }),
        )
        .min(1)
        .describe("Chronological items displayed in editorial timeline layout."),
    })
    .describe("Editorial vertical timeline for career, education, teaching, or research evolution."),
};

export const FollowUpBarApi = {
  name: "FollowUpBar" as const,
  schema: z
    .object({
      promptLabel: CommonSchemas.DynamicString.optional().describe(
        "Short label above chips (default 'Continue exploring').",
      ),
      suggestions: z
        .array(
          z.object({
            label: CommonSchemas.DynamicString.describe("Concise clickable chip label (3-8 words)."),
            query: CommonSchemas.DynamicString.describe("Full follow-up question sent to the agent when clicked."),
          }),
        )
        .min(1)
        .max(5)
        .describe("2 to 4 contextual next questions tailored to what the visitor just read."),
    })
    .describe("Contextual follow-up question chips that keep the visitor exploring interactively."),
};

export const DiagramApi = {
  name: "Diagram" as const,
  schema: z
    .object({
      kind: z
        .enum(["flow", "sequence", "state"])
        .describe(
          "Diagram type: 'flow' for system architectures, pipelines, or taxonomies; 'sequence' for agent/environment/tool interaction loops; 'state' for state machines or lifecycles.",
        ),
      title: CommonSchemas.DynamicString.optional().describe(
        "Concise editorial title displayed above the diagram.",
      ),
      caption: CommonSchemas.DynamicString.optional().describe(
        "Short 1-2 sentence explanatory caption below the diagram.",
      ),
      direction: z
        .enum(["TD", "LR"])
        .optional()
        .describe("Flowchart layout direction ('TD' top-down default for crisp readability; 'LR' left-to-right for compact 3-5 node chains). Only used for kind='flow'."),
      groups: z
        .array(
          z.object({
            id: CommonSchemas.DynamicString.describe("Short unique group ID referenced by node.group."),
            label: CommonSchemas.DynamicString.describe("Human-readable group heading."),
          }),
        )
        .optional()
        .describe("Optional visual sub-groups for kind='flow'."),
      nodes: z
        .array(
          z.object({
            id: CommonSchemas.DynamicString.describe("Short unique node ID (e.g. 'obs', 'planner')."),
            label: CommonSchemas.DynamicString.describe("Short node title (2-5 words)."),
            sublabel: CommonSchemas.DynamicString.optional().describe("Optional concise subtitle (e.g. 'LLM prior' or 'MCTS')."),
            shape: z
              .enum(["box", "rounded", "diamond", "stadium", "cylinder"])
              .optional()
              .describe("Node shape (default 'rounded'; use 'diamond' for decisions, 'cylinder' for memory/data, 'stadium' for inputs/outputs)."),
            group: CommonSchemas.DynamicString.optional().describe("Optional group ID matching an entry in groups."),
            emphasis: z
              .enum(["default", "accent", "muted"])
              .optional()
              .describe("Visual weight: 'accent' for key novel modules, 'muted' for external/fixed inputs, 'default' otherwise."),
          }),
        )
        .optional()
        .describe("Nodes for kind='flow' (aim for 4-10 clean nodes, max 14)."),
      edges: z
        .array(
          z.object({
            from: CommonSchemas.DynamicString.describe("Source node ID."),
            to: CommonSchemas.DynamicString.describe("Target node ID."),
            label: CommonSchemas.DynamicString.optional().describe("Optional concise edge label (1-4 words)."),
            style: z
              .enum(["solid", "dashed"])
              .optional()
              .describe("Line style ('solid' for primary data/control flow, 'dashed' for feedback/optional links)."),
          }),
        )
        .optional()
        .describe("Directed edges between nodes for kind='flow'."),
      actors: z
        .array(
          z.object({
            id: CommonSchemas.DynamicString.describe("Short unique participant ID (e.g. 'agent', 'env')."),
            label: CommonSchemas.DynamicString.describe("Display name (e.g. 'Neurosymbolic Agent')."),
          }),
        )
        .optional()
        .describe("Participants for kind='sequence' (aim for 2-5 actors)."),
      steps: z
        .array(
          z.object({
            from: CommonSchemas.DynamicString.describe("Sender actor ID."),
            to: CommonSchemas.DynamicString.describe("Receiver actor ID."),
            label: CommonSchemas.DynamicString.describe("Concise message or action description."),
            style: z
              .enum(["solid", "dashed"])
              .optional()
              .describe("'solid' for actions/calls, 'dashed' for observations/responses."),
            note: CommonSchemas.DynamicString.optional().describe("Optional brief annotation shown alongside the step."),
          }),
        )
        .optional()
        .describe("Ordered interaction messages for kind='sequence' (aim for 3-10 steps)."),
      states: z
        .array(
          z.object({
            id: CommonSchemas.DynamicString.describe("Short unique state ID."),
            label: CommonSchemas.DynamicString.describe("Readable state label."),
          }),
        )
        .optional()
        .describe("Named states for kind='state' (aim for 3-8 states)."),
      transitions: z
        .array(
          z.object({
            from: CommonSchemas.DynamicString.describe("Source state ID, or 'START' for the initial entry point."),
            to: CommonSchemas.DynamicString.describe("Target state ID, or 'END' for a terminal state."),
            label: CommonSchemas.DynamicString.optional().describe("Optional transition trigger or condition."),
          }),
        )
        .optional()
        .describe("Directed transitions for kind='state'."),
    })
    .describe(
      "Structured conceptual diagram compiled deterministically into a themed SVG diagram (architecture flowcharts, interaction sequence loops, or state machines) with click-to-zoom lightbox.",
    ),
};

export const MONOGRAPH_CUSTOM_COMPONENT_APIS = [
  SectionHeaderApi,
  EditorialProseApi,
  MetricStripApi,
  PaperCardApi,
  PaperCollectionApi,
  FigurePlateApi,
  DiagramApi,
  ComparisonTableApi,
  TimelineApi,
  FollowUpBarApi,
] as const;

export const MONOGRAPH_CATALOG_INSTRUCTIONS = `
You are composing interactive research pages for Panagiotis Lymperopoulos's personal website.

Composition guidelines:
- Always put a single root \`Column\` at the top level.
- Start with a \`SectionHeader\` giving a clear editorial title and short kicker.
- Mix components thoughtfully so each page feels clean, visual, and easy to scan rather than a wall of chat text:
  - Use \`EditorialProse\` for crisp synthesis, intuition, and KaTeX math (with optional short \`marginalia\`).
  - Use \`MetricStrip\` when highlighting 2-4 strong quantitative results or key facts.
  - Use \`PaperCard\` or \`PaperCollection\` with exact canonical \`paperId\`s whenever referencing specific papers.
  - Use \`FigurePlate\` with exact \`figureId\`s returned by \`get_paper_figures\` or \`search_figures\` ONLY when the discussion is specifically about that paper (or the visitor explicitly asks for figures). Avoid showing paper figures in broad overview, bio, or career pages where there is not enough paper context.
  - Use \`Diagram\` when a clean conceptual architecture flowchart (\`kind="flow"\`), agent/environment interaction loop (\`kind="sequence"\`), or execution/learning lifecycle (\`kind="state"\`) clarifies a method, paper pipeline, or research synthesis—especially when the visitor asks for a diagram or visual explanation. Keep diagrams focused (4-10 nodes/steps) with crisp labels.
  - Use \`ComparisonTable\` when comparing 2+ papers, algorithms, or research themes.
  - Use \`Timeline\` for career history, education, teaching, or research arc questions.
  - End EVERY page with a \`FollowUpBar\` offering 3-4 genuinely insightful, specific next questions.
- NEVER invent a \`paperId\` or \`figureId\`. Only use IDs present in the Publication Catalog or returned by tools.
`.trim();

/**
 * Schema-only catalog (no React runtime required) used to export the canonical
 * `monograph_catalog.json` shared with the Python Google ADK backend.
 */
export function buildMonographSchemaCatalog() {
  return basicCatalog.derive({
    catalogId: MONOGRAPH_CATALOG_ID,
    components: [
      ...MONOGRAPH_BASIC_COMPONENTS,
      ...MONOGRAPH_CUSTOM_COMPONENT_APIS,
    ],
    functions: ["formatString"],
    instructions: MONOGRAPH_CATALOG_INSTRUCTIONS,
  });
}
