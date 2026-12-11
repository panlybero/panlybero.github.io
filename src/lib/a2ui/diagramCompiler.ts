export type DiagramKind = "flow" | "sequence" | "state";
export type DiagramDirection = "LR" | "TD";
export type FlowNodeShape = "box" | "rounded" | "diamond" | "stadium" | "cylinder";
export type FlowNodeEmphasis = "default" | "accent" | "muted";
export type EdgeStyle = "solid" | "dashed";

export interface DiagramGroup {
  id: string;
  label: string;
}

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  shape?: FlowNodeShape;
  group?: string;
  emphasis?: FlowNodeEmphasis;
}

export interface DiagramEdge {
  from?: string;
  to?: string;
  source?: string;
  target?: string;
  label?: string;
  style?: EdgeStyle;
}

export interface DiagramActor {
  id: string;
  label: string;
}

export interface DiagramStep {
  from?: string;
  to?: string;
  source?: string;
  target?: string;
  label: string;
  style?: EdgeStyle;
  note?: string;
}

export interface DiagramState {
  id: string;
  label: string;
}

export interface DiagramTransition {
  from?: string;
  to?: string;
  source?: string;
  target?: string;
  label?: string;
}

export interface DiagramSpec {
  kind: DiagramKind;
  title?: string;
  caption?: string;
  direction?: DiagramDirection;
  groups?: DiagramGroup[];
  nodes?: DiagramNode[];
  edges?: DiagramEdge[];
  actors?: DiagramActor[];
  steps?: DiagramStep[];
  states?: DiagramState[];
  transitions?: DiagramTransition[];
}

export interface CompiledDiagram {
  definition: string;
  kindLabel: string;
  nodeCount: number;
}

const MAX_FLOW_NODES = 16;
const MAX_FLOW_EDGES = 36;
const MAX_FLOW_GROUPS = 6;
const MAX_SEQ_ACTORS = 8;
const MAX_SEQ_STEPS = 20;
const MAX_STATES = 14;
const MAX_TRANSITIONS = 28;

function cleanText(raw: unknown, maxLen = 72): string {
  if (typeof raw !== "string") return "";
  const stripped = raw
    .replace(/<[^>]*>/g, "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/[`\\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (stripped.length <= maxLen) return stripped;
  return `${stripped.slice(0, maxLen - 1).trimEnd()}…`;
}

function escapeQuoted(raw: unknown, maxLen = 72): string {
  return cleanText(raw, maxLen)
    .replace(/"/g, "'")
    .replace(/\|/g, "∣")
    .replace(/;/g, ",")
    .replace(/#/g, "");
}

function escapeSequenceText(raw: unknown, maxLen = 72): string {
  return cleanText(raw, maxLen)
    .replace(/"/g, "'")
    .replace(/;/g, ",")
    .replace(/:/g, " -")
    .replace(/#/g, "")
    .replace(/-->|-->>|->>|->/g, " to ");
}

function escapeStateText(raw: unknown, maxLen = 68): string {
  return cleanText(raw, maxLen)
    .replace(/"/g, "'")
    .replace(/;/g, ",")
    .replace(/:/g, " -")
    .replace(/#/g, "")
    .replace(/-->/g, " to ");
}

function formatFlowNode(
  safeId: string,
  label: string,
  sublabel: string | undefined,
  shape: FlowNodeShape | undefined,
): string {
  const main = escapeQuoted(label, 52) || safeId;
  const sub = sublabel ? escapeQuoted(sublabel, 48) : "";
  const text = sub ? `${main}\n${sub}` : main;

  switch (shape) {
    case "box":
      return `${safeId}["${text}"]`;
    case "diamond":
      return `${safeId}{"${text}"}`;
    case "stadium":
      return `${safeId}(["${text}"])`;
    case "cylinder":
      return `${safeId}[("${text}")]`;
    case "rounded":
    default:
      return `${safeId}("${text}")`;
  }
}

function compileFlow(spec: DiagramSpec, isDark: boolean): CompiledDiagram | null {
  const rawNodes = Array.isArray(spec.nodes) ? spec.nodes : [];
  const rawEdges = Array.isArray(spec.edges) ? spec.edges : [];
  const rawGroups = Array.isArray(spec.groups) ? spec.groups : [];

  if (rawNodes.length === 0 && rawEdges.length === 0) return null;

  // Prefer vertical TD layout by default (and automatically for wide 6+ node graphs)
  // so text stays crisp and legible inline on both desktop columns and mobile screens.
  const requestedDir: DiagramDirection = spec.direction === "LR" ? "LR" : "TD";
  const dir: DiagramDirection =
    requestedDir === "LR" && rawNodes.length >= 6 ? "TD" : requestedDir;
  const nodeIdMap = new Map<string, string>();
  const normalizedNodes: Array<{
    rawId: string;
    safeId: string;
    label: string;
    sublabel?: string;
    shape?: FlowNodeShape;
    group?: string;
    emphasis: FlowNodeEmphasis;
  }> = [];

  const registerNode = (
    rawId: string,
    node?: Partial<DiagramNode>,
  ): string | null => {
    const key = rawId.trim();
    if (!key) return null;
    const existing = nodeIdMap.get(key);
    if (existing) return existing;
    if (normalizedNodes.length >= MAX_FLOW_NODES) return null;
    const safeId = `n${normalizedNodes.length}`;
    nodeIdMap.set(key, safeId);
    const emphasis: FlowNodeEmphasis =
      node?.emphasis === "accent" || node?.emphasis === "muted"
        ? node.emphasis
        : "default";
    normalizedNodes.push({
      rawId: key,
      safeId,
      label: node?.label || key,
      sublabel: node?.sublabel,
      shape: node?.shape,
      group: node?.group?.trim() || undefined,
      emphasis,
    });
    return safeId;
  };

  for (const n of rawNodes) {
    if (n && typeof n.id === "string") {
      registerNode(n.id, n);
    }
  }

  const normalizedEdges: Array<{
    fromId: string;
    toId: string;
    label: string;
    style: EdgeStyle;
  }> = [];

  for (const e of rawEdges) {
    if (normalizedEdges.length >= MAX_FLOW_EDGES) break;
    if (!e) continue;
    const rawFrom = typeof e.from === "string" ? e.from : e.source;
    const rawTo = typeof e.to === "string" ? e.to : e.target;
    if (!rawFrom || !rawTo) continue;
    const fromId = registerNode(rawFrom);
    const toId = registerNode(rawTo);
    if (!fromId || !toId) continue;
    normalizedEdges.push({
      fromId,
      toId,
      label: e.label ? escapeQuoted(e.label, 38) : "",
      style: e.style === "dashed" ? "dashed" : "solid",
    });
  }

  if (normalizedNodes.length === 0) return null;

  // Prepare groups (include declared groups + any implicit node.group references)
  const groupIdMap = new Map<string, { safeId: string; label: string }>();
  const registerGroup = (rawId: string, label?: string) => {
    const key = rawId.trim();
    if (!key || groupIdMap.has(key) || groupIdMap.size >= MAX_FLOW_GROUPS) return;
    groupIdMap.set(key, {
      safeId: `g${groupIdMap.size}`,
      label: escapeQuoted(label || key, 44) || key,
    });
  };
  for (const g of rawGroups) {
    if (g && typeof g.id === "string") {
      registerGroup(g.id, g.label);
    }
  }
  for (const n of normalizedNodes) {
    if (n.group) {
      registerGroup(n.group, n.group);
    }
  }

  const lines: string[] = [`flowchart ${dir}`];

  // Emit ungrouped nodes first
  const groupedBuckets = new Map<string, typeof normalizedNodes>();
  for (const n of normalizedNodes) {
    if (n.group && groupIdMap.has(n.group)) {
      const bucket = groupedBuckets.get(n.group) ?? [];
      bucket.push(n);
      groupedBuckets.set(n.group, bucket);
    } else {
      lines.push(`  ${formatFlowNode(n.safeId, n.label, n.sublabel, n.shape)}`);
    }
  }

  // Emit subgraphs
  const emittedGroupSafeIds: string[] = [];
  for (const [rawGroupId, groupMeta] of groupIdMap.entries()) {
    const members = groupedBuckets.get(rawGroupId);
    if (!members || members.length === 0) continue;
    emittedGroupSafeIds.push(groupMeta.safeId);
    lines.push(`  subgraph ${groupMeta.safeId} ["${groupMeta.label}"]`);
    for (const n of members) {
      lines.push(`    ${formatFlowNode(n.safeId, n.label, n.sublabel, n.shape)}`);
    }
    lines.push("  end");
  }

  // Emit edges
  for (const e of normalizedEdges) {
    const arrow = e.style === "dashed" ? "-.->" : "-->";
    if (e.label) {
      lines.push(`  ${e.fromId} ${arrow}|"${e.label}"| ${e.toId}`);
    } else {
      lines.push(`  ${e.fromId} ${arrow} ${e.toId}`);
    }
  }

  // Editorial class definitions tuned to light / dark palette
  if (isDark) {
    lines.push("  classDef defNode fill:#1B1917,stroke:#524C44,color:#EDE8DF,stroke-width:1.25px;");
    lines.push("  classDef accentNode fill:#1E2A3B,stroke:#8BB4E8,color:#E7F1FC,stroke-width:1.75px;");
    lines.push("  classDef mutedNode fill:#23201D,stroke:#443F38,color:#C2BCB2,stroke-width:1px,stroke-dasharray:4 3;");
  } else {
    lines.push("  classDef defNode fill:#FFFFFF,stroke:#B8B0A2,color:#171614,stroke-width:1.25px;");
    lines.push("  classDef accentNode fill:#EDF3FB,stroke:#1B3B6F,color:#12294F,stroke-width:1.75px;");
    lines.push("  classDef mutedNode fill:#F4F0E8,stroke:#C8C1B4,color:#4A4742,stroke-width:1px,stroke-dasharray:4 3;");
  }

  for (const n of normalizedNodes) {
    const cls =
      n.emphasis === "accent"
        ? "accentNode"
        : n.emphasis === "muted"
          ? "mutedNode"
          : "defNode";
    lines.push(`  class ${n.safeId} ${cls}`);
  }

  for (const gSafe of emittedGroupSafeIds) {
    if (isDark) {
      lines.push(`  style ${gSafe} fill:#161412,stroke:#3D3832,stroke-dasharray:4 3,color:#C2BCB2`);
    } else {
      lines.push(`  style ${gSafe} fill:#F7F4EE,stroke:#CCC5B8,stroke-dasharray:4 3,color:#4A4742`);
    }
  }

  return {
    definition: lines.join("\n"),
    kindLabel: "ARCHITECTURE DIAGRAM",
    nodeCount: normalizedNodes.length,
  };
}

function compileSequence(spec: DiagramSpec): CompiledDiagram | null {
  const rawActors = Array.isArray(spec.actors) ? spec.actors : [];
  const rawSteps = Array.isArray(spec.steps) ? spec.steps : [];
  if (rawSteps.length === 0) return null;

  const actorMap = new Map<string, { safeId: string; label: string }>();
  const registerActor = (rawId: string, label?: string): string | null => {
    const key = rawId.trim();
    if (!key) return null;
    const existing = actorMap.get(key);
    if (existing) return existing.safeId;
    if (actorMap.size >= MAX_SEQ_ACTORS) return null;
    const safeId = `a${actorMap.size}`;
    actorMap.set(key, {
      safeId,
      label: escapeSequenceText(label || key, 36) || key,
    });
    return safeId;
  };

  for (const a of rawActors) {
    if (a && typeof a.id === "string") {
      registerActor(a.id, a.label);
    }
  }

  const normalizedSteps: Array<{
    fromId: string;
    toId: string;
    label: string;
    style: EdgeStyle;
    note?: string;
  }> = [];

  for (const s of rawSteps) {
    if (normalizedSteps.length >= MAX_SEQ_STEPS) break;
    if (!s) continue;
    const rawFrom = typeof s.from === "string" ? s.from : s.source;
    const rawTo = typeof s.to === "string" ? s.to : s.target;
    if (!rawFrom || !rawTo) continue;
    const fromId = registerActor(rawFrom);
    const toId = registerActor(rawTo);
    if (!fromId || !toId) continue;
    normalizedSteps.push({
      fromId,
      toId,
      label: escapeSequenceText(s.label, 64) || "message",
      style: s.style === "dashed" ? "dashed" : "solid",
      note: s.note ? escapeSequenceText(s.note, 64) : undefined,
    });
  }

  if (normalizedSteps.length === 0 || actorMap.size === 0) return null;

  const lines: string[] = ["sequenceDiagram"];
  for (const actor of actorMap.values()) {
    lines.push(`  participant ${actor.safeId} as ${actor.label}`);
  }
  for (const step of normalizedSteps) {
    const arrow = step.style === "dashed" ? "-->>" : "->>";
    lines.push(`  ${step.fromId}${arrow}${step.toId}: ${step.label}`);
    if (step.note) {
      if (step.fromId === step.toId) {
        lines.push(`  Note right of ${step.toId}: ${step.note}`);
      } else {
        lines.push(`  Note over ${step.fromId},${step.toId}: ${step.note}`);
      }
    }
  }

  return {
    definition: lines.join("\n"),
    kindLabel: "INTERACTION DIAGRAM",
    nodeCount: actorMap.size,
  };
}

function isTerminalMarker(id: string): boolean {
  const norm = id.trim().toLowerCase();
  return (
    norm === "start" ||
    norm === "end" ||
    norm === "[*]" ||
    norm === "__start__" ||
    norm === "__end__"
  );
}

function compileState(spec: DiagramSpec): CompiledDiagram | null {
  const rawStates = Array.isArray(spec.states) ? spec.states : [];
  const rawTransitions = Array.isArray(spec.transitions) ? spec.transitions : [];
  if (rawTransitions.length === 0 && rawStates.length === 0) return null;

  const stateMap = new Map<string, { safeId: string; label: string }>();
  const registerState = (rawId: string, label?: string): string | null => {
    const key = rawId.trim();
    if (!key) return null;
    if (isTerminalMarker(key)) return "[*]";
    const existing = stateMap.get(key);
    if (existing) return existing.safeId;
    if (stateMap.size >= MAX_STATES) return null;
    const safeId = `s${stateMap.size}`;
    stateMap.set(key, {
      safeId,
      label: escapeQuoted(label || key, 48) || key,
    });
    return safeId;
  };

  for (const st of rawStates) {
    if (st && typeof st.id === "string") {
      registerState(st.id, st.label);
    }
  }

  const normalizedTransitions: Array<{
    fromId: string;
    toId: string;
    label: string;
  }> = [];

  for (const t of rawTransitions) {
    if (normalizedTransitions.length >= MAX_TRANSITIONS) break;
    if (!t) continue;
    const rawFrom = typeof t.from === "string" ? t.from : t.source;
    const rawTo = typeof t.to === "string" ? t.to : t.target;
    if (!rawFrom || !rawTo) continue;
    const fromId = registerState(rawFrom);
    const toId = registerState(rawTo);
    if (!fromId || !toId) continue;
    normalizedTransitions.push({
      fromId,
      toId,
      label: t.label ? escapeStateText(t.label, 52) : "",
    });
  }

  if (stateMap.size === 0 && normalizedTransitions.length === 0) return null;

  const lines: string[] = ["stateDiagram-v2"];
  for (const st of stateMap.values()) {
    lines.push(`  state "${st.label}" as ${st.safeId}`);
  }
  for (const tr of normalizedTransitions) {
    if (tr.label) {
      lines.push(`  ${tr.fromId} --> ${tr.toId} : ${tr.label}`);
    } else {
      lines.push(`  ${tr.fromId} --> ${tr.toId}`);
    }
  }

  return {
    definition: lines.join("\n"),
    kindLabel: "STATE DIAGRAM",
    nodeCount: stateMap.size,
  };
}

export function compileDiagramToMermaid(
  spec: DiagramSpec,
  isDark: boolean,
): CompiledDiagram | null {
  if (!spec || typeof spec !== "object") return null;
  if (spec.kind === "sequence") return compileSequence(spec);
  if (spec.kind === "state") return compileState(spec);
  return compileFlow(spec, isDark);
}

export function getMermaidThemeVariables(isDark: boolean): Record<string, string> {
  if (isDark) {
    return {
      darkMode: "true",
      background: "#161412",
      fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
      fontSize: "14px",
      primaryColor: "#1B1917",
      primaryTextColor: "#EDE8DF",
      primaryBorderColor: "#524C44",
      secondaryColor: "#23201D",
      secondaryTextColor: "#C2BCB2",
      secondaryBorderColor: "#443F38",
      tertiaryColor: "#1E2A3B",
      tertiaryTextColor: "#E7F1FC",
      tertiaryBorderColor: "#8BB4E8",
      lineColor: "#8E887E",
      textColor: "#EDE8DF",
      mainBkg: "#1B1917",
      nodeBorder: "#524C44",
      clusterBkg: "#161412",
      clusterBorder: "#3D3832",
      edgeLabelBackground: "#161412",
      actorBkg: "#1E2A3B",
      actorBorder: "#8BB4E8",
      actorTextColor: "#EDE8DF",
      actorLineColor: "#524C44",
      signalColor: "#C2BCB2",
      signalTextColor: "#EDE8DF",
      labelBoxBkgColor: "#23201D",
      labelBoxBorderColor: "#443F38",
      labelTextColor: "#EDE8DF",
      noteBkgColor: "#26221D",
      noteBorderColor: "#8F6A44",
      noteTextColor: "#EDE8DF",
      transitionColor: "#8E887E",
      transitionLabelColor: "#C2BCB2",
      stateBkg: "#1B1917",
      stateLabelColor: "#EDE8DF",
      compositeBackground: "#161412",
    };
  }

  return {
    darkMode: "false",
    background: "#FAF8F4",
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
    fontSize: "14px",
    primaryColor: "#FFFFFF",
    primaryTextColor: "#171614",
    primaryBorderColor: "#B8B0A2",
    secondaryColor: "#F4F0E8",
    secondaryTextColor: "#4A4742",
    secondaryBorderColor: "#C8C1B4",
    tertiaryColor: "#EDF3FB",
    tertiaryTextColor: "#12294F",
    tertiaryBorderColor: "#1B3B6F",
    lineColor: "#767168",
    textColor: "#171614",
    mainBkg: "#FFFFFF",
    nodeBorder: "#B8B0A2",
    clusterBkg: "#F7F4EE",
    clusterBorder: "#CCC5B8",
    edgeLabelBackground: "#FAF8F4",
    actorBkg: "#EDF3FB",
    actorBorder: "#1B3B6F",
    actorTextColor: "#171614",
    actorLineColor: "#B8B0A2",
    signalColor: "#4A4742",
    signalTextColor: "#171614",
    labelBoxBkgColor: "#F4F0E8",
    labelBoxBorderColor: "#C8C1B4",
    labelTextColor: "#171614",
    noteBkgColor: "#FBF5EC",
    noteBorderColor: "#C79A73",
    noteTextColor: "#171614",
    transitionColor: "#767168",
    transitionLabelColor: "#4A4742",
    stateBkg: "#FFFFFF",
    stateLabelColor: "#171614",
    compositeBackground: "#FAF8F4",
  };
}
