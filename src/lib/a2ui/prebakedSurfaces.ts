import { experience, education, teaching, publications } from "../data";
import { MONOGRAPH_CATALOG_ID } from "./catalogSchema";

export interface PrebakedStep {
  label: string;
  kind: "status" | "tool";
  delayMs: number;
}

export interface StarterExploration {
  id: string;
  label: string;
  query: string;
  mode: "prebaked" | "live";
  shortTabTitle: string;
  simulatedSteps?: PrebakedStep[];
  buildMessages?: (surfaceId: string) => Record<string, unknown>[];
  summaryText?: string;
}

function makeSurface(
  surfaceId: string,
  components: Record<string, unknown>[],
): Record<string, unknown>[] {
  return [
    {
      version: "1.0",
      createSurface: {
        surfaceId,
        catalogId: MONOGRAPH_CATALOG_ID,
        components,
      },
    },
  ];
}

export const STARTER_EXPLORATIONS: StarterExploration[] = [
  {
    id: "research-overview",
    label: "Research overview",
    query: "Give me an overview of Panagiotis's research themes and highlights",
    mode: "prebaked",
    shortTabTitle: "Research Overview",
    simulatedSteps: [
      { label: "Reviewing Panagiotis's profile & research pillars...", kind: "status", delayMs: 220 },
      { label: "Indexing 16 publications across Google NYC & Tufts PhD", kind: "tool", delayMs: 240 },
      { label: "Preparing overview...", kind: "status", delayMs: 180 },
    ],
    summaryText:
      "Research overview covering Panagiotis's current work at Google NYC on agent evaluations, self-improvement, and continual learning, and his Tufts PhD on neurosymbolic AI, symbol grounding, and stochastic world models.",
    buildMessages: (surfaceId) =>
      makeSurface(surfaceId, [
        {
          id: "hdr",
          component: "SectionHeader",
          kicker: "RESEARCH AGENDA · GOOGLE NYC & TUFTS PHD",
          title: "From Neurosymbolic Grounding to Continually Improving Agents",
          subtitle:
            "Connecting structured reasoning, probabilistic world models, and rigorous agent evaluation.",
        },
        {
          id: "metrics",
          component: "MetricStrip",
          items: [
            { value: "Google NYC", label: "Current Role", note: "Agent evals & continual learning" },
            { value: `${publications.length}`, label: "Publications", note: "TMLR, AIJ, AAMAS, AISTATS, NeSy" },
            { value: "Tufts PhD", label: "Doctorate (2026)", note: "Neurosymbolic AI & symbol grounding" },
            { value: "3 Threads", label: "Core Themes", note: "Agents · Grounding · Science" },
          ],
        },
        {
          id: "current_prose",
          component: "EditorialProse",
          marginalia: "Current · Google NYC",
          markdown:
            "At **Google in New York City**, Panagiotis's day-to-day work in **agent evaluations**, **self-improvement**, and **continual learning** centers on two main challenges: **(1)** understanding what makes an agent evaluation trustworthy and high-signal—and how to create them at scale—and **(2)** leveraging the paper trail agents leave behind at large scale (trajectories, artifacts, pull requests) so they fail less often and operate more efficiently.",
        },
        {
          id: "phd_prose",
          component: "EditorialProse",
          marginalia: "Doctoral Research · Tufts",
          markdown:
            "His doctoral work at **Tufts University** bridged neural perception and symbolic reasoning under weak supervision: preventing *reasoning shortcuts* via generative proxies (**EGP**, TMLR '26), grounding symbols for SAT planners (**Act-to-Ground**, NeSy '25), quantifying uncertainty in tool-calling LLMs (**Tools in the Loop**, AAMAS '25), and factorizing stochastic world dynamics into evolved Python code plus causal Bayesian networks (**CASSANDRA**, 2026).",
        },
        {
          id: "selected_col",
          component: "PaperCollection",
          heading: "Representative Publications",
          paperIds: [
            "cassandra-2026",
            "egp-2026",
            "act-to-ground-2025",
            "tools-in-the-loop-2025",
          ],
          compact: true,
        },
        {
          id: "follow",
          component: "FollowUpBar",
          promptLabel: "Explore further",
          suggestions: [
            {
              label: "Walk me through CASSANDRA with figures",
              query: "Walk me through the CASSANDRA paper with figures",
            },
            {
              label: "Compare Act-to-Ground and EGP",
              query: "Compare Act-to-Ground and Efficient Generative Proxies in detail",
            },
            {
              label: "How does Tools in the Loop quantify uncertainty?",
              query: "How does Tools in the Loop quantify uncertainty for tool-using LLMs? Show relevant figures.",
            },
            {
              label: "Experience & academic background",
              query: "Show Panagiotis's work experience, education, and teaching background",
            },
          ],
        },
        {
          id: "root",
          component: "Column",
          children: [
            "hdr",
            "metrics",
            "current_prose",
            "phd_prose",
            "selected_col",
            "follow",
          ],
        },
      ]),
  },
  {
    id: "cassandra-walkthrough",
    label: "Walk me through CASSANDRA",
    query: "Walk me through the CASSANDRA paper with figures",
    mode: "prebaked",
    shortTabTitle: "CASSANDRA (2026)",
    simulatedSteps: [
      { label: "Opening CASSANDRA (2026)...", kind: "tool", delayMs: 210 },
      { label: "Found 2 figures in CASSANDRA (2026)", kind: "tool", delayMs: 230 },
      { label: "Preparing figures & equations...", kind: "status", delayMs: 190 },
    ],
    summaryText:
      "Deep dive into CASSANDRA (arXiv:2601.18620), showing Figure 1 (hybrid programmatic + probabilistic architecture) and Figure 2 (CoffeeShopSim causal DAG evolution).",
    buildMessages: (surfaceId) =>
      makeSurface(surfaceId, [
        {
          id: "hdr",
          component: "SectionHeader",
          kicker: "WORLD MODELS · ARXIV:2601.18620 (2026)",
          title: "CASSANDRA: Programmatic & Probabilistic World Modeling",
          subtitle:
            "Why pure code world models break on stochastic environments—and how factorizing dynamics into evolved Python + causal Bayesian networks fixes it.",
        },
        {
          id: "metrics",
          component: "MetricStrip",
          items: [
            { value: "2-Branch", label: "Factorization", note: "Deterministic code + stochastic DAG" },
            { value: "LLM Prior", label: "Structure Search", note: "Simulated annealing over causal DAGs" },
            { value: "Quantile", label: "Conditional Models", note: "Calibrated distributions per node" },
            { value: "MCTS", label: "Downstream Planning", note: "MAPs & CoffeeShopSim benchmarks" },
          ],
        },
        {
          id: "intro",
          component: "EditorialProse",
          marginalia: "Core Factorization",
          markdown:
            "Realistic business and decision environments mix **deterministic mechanics** (budget deductions, placement preconditions) with **irreducible stochasticity** (customer arrivals, satisfaction drift). **CASSANDRA** explicitly factorizes transition dynamics into two specialized subsystems:\n\n1. **Programmatic deterministic rules** — LLM-initialized executable Python (precondition, action, and dynamic rules) iteratively refined by an **evolutionary algorithm** scored against observed trajectories $\\mathcal{D}$ and documentation $\\mathcal{L}$.\n2. **Probabilistic causal DAG** — a Bayesian network whose structure is searched via **simulated annealing** combining a data-likelihood objective and an LLM structural prior $\\mathcal{J}(\\theta, \\mathcal{D}, \\mathcal{L})$, paired with quantile-regression conditional estimators.",
        },
        {
          id: "fig1",
          component: "FigurePlate",
          figureId: "cassandra-2026-fig-1",
          commentary:
            "End-to-end architecture: LLM initialization from documentation $\\mathcal{L}$ seeds both executable rules (top) and an initial causal DAG (bottom), which are jointly refined from observed transitions $\\mathcal{D}$ into the final world model.",
          showOriginalCaption: true,
        },
        {
          id: "fig2",
          component: "FigurePlate",
          figureId: "cassandra-2026-fig-2",
          commentary:
            "In CoffeeShopSim, simulated annealing discovers missing causal pathways—linking Shop Level and Price through Customer Satisfaction, Customers, Milk/Coffee Inventory, and Cleanliness directly to Budget.",
          showOriginalCaption: true,
        },
        {
          id: "cmp",
          component: "ComparisonTable",
          title: "How CASSANDRA Differs from Prior World Model Paradigms",
          columns: ["Approach", "Deterministic Rules", "Stochasticity", "Interpretability"],
          rows: [
            ["Pure LLM-Code WMs (e.g. WALL-E)", "Synthesized Python", "Poor / brittle point estimates", "High (code)"],
            ["Black-box Neural WMs", "Implicit in weights", "Learned, data-hungry", "Low"],
            ["**CASSANDRA**", "Evolutionarily revised code", "Causal DAG + quantile conditionals", "High (code + DAG)"],
          ],
          caption: "Synthesized from CASSANDRA (2026) and MAPs (2025) evaluations.",
        },
        {
          id: "paper",
          component: "PaperCard",
          paperId: "cassandra-2026",
          highlightNote:
            "Developed during Panagiotis's research internship at Skyfall alongside the Mini Amusement Parks (MAPs) benchmark.",
          showAbstract: false,
        },
        {
          id: "follow",
          component: "FollowUpBar",
          promptLabel: "Dig deeper",
          suggestions: [
            {
              label: "What quantitative gains does CASSANDRA achieve on MAPs?",
              query: "What are the exact quantitative results of CASSANDRA on MAPs and CoffeeShopSim?",
            },
            {
              label: "Explain the simulated annealing objective in detail",
              query: "How does CASSANDRA's simulated annealing DAG search and LLM structural prior work mathematically?",
            },
            {
              label: "Tell me about the MAPs benchmark",
              query: "Walk me through the Mini Amusement Parks (MAPs) paper with figures",
            },
          ],
        },
        {
          id: "root",
          component: "Column",
          children: ["hdr", "metrics", "intro", "fig1", "fig2", "cmp", "paper", "follow"],
        },
      ]),
  },
  {
    id: "selected-papers",
    label: "Selected papers",
    query: "Show me Panagiotis's selected publications",
    mode: "prebaked",
    shortTabTitle: "Selected Papers",
    simulatedSteps: [
      { label: "Searching Panagiotis's publication catalog...", kind: "tool", delayMs: 200 },
      { label: "Ranking highlighted papers across 2020–2026", kind: "tool", delayMs: 220 },
      { label: "Composing interactive bibliography...", kind: "status", delayMs: 170 },
    ],
    summaryText:
      "Curated portfolio of Panagiotis's highlighted papers (CASSANDRA, EGP, Act-to-Ground, Tools in the Loop) plus additional publications across Neurosymbolic AI, ML & Agents, and ML for Science.",
    buildMessages: (surfaceId) =>
      makeSurface(surfaceId, [
        {
          id: "hdr",
          component: "SectionHeader",
          kicker: "CURATED BIBLIOGRAPHY · 2020–2026",
          title: "Selected Publications",
          subtitle:
            "Click Deep dive or Show figures on any paper to have the live Research Assistant open the full PDF and explain it.",
        },
        {
          id: "c1",
          component: "PaperCard",
          paperId: "cassandra-2026",
          highlightNote:
            "Hybrid programmatic + causal Bayesian network world model for stochastic planning domains.",
          showAbstract: false,
        },
        {
          id: "c2",
          component: "PaperCard",
          paperId: "egp-2026",
          highlightNote:
            "Overcomes neurosymbolic reasoning shortcuts without pixel-level reconstruction using an offline autoencoder + UMAP + GMM proxy.",
          showAbstract: false,
        },
        {
          id: "c3",
          component: "PaperCard",
          paperId: "act-to-ground-2025",
          highlightNote:
            "Weakly supervised neural symbol grounding for SAT planners via randomized-projection MCMC and score matching.",
          showAbstract: false,
        },
        {
          id: "c4",
          component: "PaperCard",
          paperId: "tools-in-the-loop-2025",
          highlightNote:
            "Formalizes sequential uncertainty propagation in tool-calling LLM QA and introduces the Strong Tool Approximation (STA).",
          showAbstract: false,
        },
        {
          id: "more",
          component: "PaperCollection",
          heading: "More Recent & Notable Work",
          paperIds: [
            "maps-2025",
            "oh-now-i-see-2024",
            "neurosymbolic-cognitive-arch-2024",
            "grape-must-2024",
            "novelgym-2024",
            "novelcraft-2023",
          ],
          compact: true,
        },
        {
          id: "follow",
          component: "FollowUpBar",
          promptLabel: "Continue exploring",
          suggestions: [
            {
              label: "Compare all symbol grounding papers",
              query: "Compare Act-to-Ground and Efficient Generative Proxies: problem, assumptions, and results",
            },
            {
              label: "Explain GRAPE-MUST with figures",
              query: "How does GRAPE-MUST achieve 100x speedups on MUS enumeration? Include figures.",
            },
            {
              label: "Show ML for Science papers",
              query: "Summarize Panagiotis's ML for Science papers (branching networks, COVID forecasting, cervical tissue imaging)",
            },
          ],
        },
        {
          id: "root",
          component: "Column",
          children: ["hdr", "c1", "c2", "c3", "c4", "more", "follow"],
        },
      ]),
  },
  {
    id: "experience-background",
    label: "Experience & background",
    query: "Show Panagiotis's work experience, education, and teaching background",
    mode: "prebaked",
    shortTabTitle: "Experience & CV",
    simulatedSteps: [
      { label: "Loading profile & curriculum vitae...", kind: "status", delayMs: 210 },
      { label: "Formatting career, doctorate & teaching timelines...", kind: "status", delayMs: 220 },
    ],
    summaryText:
      "Career timeline (Google NYC, Skyfall, Agora Labs, Optechain), Education (Tufts PhD/MS, UCLA BS), and Tufts Teaching record.",
    buildMessages: (surfaceId) =>
      makeSurface(surfaceId, [
        {
          id: "hdr",
          component: "SectionHeader",
          kicker: "CURRICULUM VITAE · INDUSTRY & ACADEMIA",
          title: "Experience, Education & Teaching",
          subtitle:
            "From computational biology at UCLA and neurosymbolic AI research at Tufts to agent research at Google NYC.",
        },
        {
          id: "exp_tl",
          component: "Timeline",
          heading: "Industry & Research Experience",
          items: experience.map((item) => ({
            period: item.period,
            title: item.position,
            subtitle: item.company,
            location: item.location,
            summary: item.summary,
            bullets: item.bullets,
          })),
        },
        {
          id: "edu_tl",
          component: "Timeline",
          heading: "Education",
          items: education.map((ed) => ({
            period: ed.period,
            title: ed.degree,
            subtitle: ed.institution,
            location: ed.location,
            summary: ed.note,
          })),
        },
        {
          id: "teach_tbl",
          component: "ComparisonTable",
          title: "Teaching at Tufts University",
          columns: ["Term", "Course", "Role", "Key Topics"],
          rows: teaching.map((t) => [t.term, `**${t.course}**`, t.role, t.topics]),
        },
        {
          id: "follow",
          component: "FollowUpBar",
          promptLabel: "Ask about his background",
          suggestions: [
            {
              label: "What did he build at Skyfall?",
              query: "What did Panagiotis work on during his Skyfall internship?",
            },
            {
              label: "Tell me about his UCLA biology research",
              query: "Tell me about Panagiotis's UCLA research on biological vascular branching networks",
            },
            {
              label: "Show his selected papers",
              query: "Show me Panagiotis's selected publications",
            },
          ],
        },
        {
          id: "root",
          component: "Column",
          children: ["hdr", "exp_tl", "edu_tl", "teach_tbl", "follow"],
        },
      ]),
  },
  {
    id: "live-compare",
    label: "Compare Act-to-Ground & EGP",
    query: "Compare Act-to-Ground and Efficient Generative Proxies in detail",
    mode: "live",
    shortTabTitle: "A2G vs EGP",
  },
];

export function findPrebakedByQuery(query: string): StarterExploration | undefined {
  const normalized = query.trim().toLowerCase();
  return STARTER_EXPLORATIONS.find(
    (item) =>
      item.mode === "prebaked" &&
      (item.query.trim().toLowerCase() === normalized ||
        item.label.trim().toLowerCase() === normalized),
  );
}
