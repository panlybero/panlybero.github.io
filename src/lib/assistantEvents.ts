export const ASSISTANT_OPEN_EVENT = "research-assistant:open";
export const ASSISTANT_WARMUP_EVENT = "research-assistant:warmup";

export interface OpenAssistantDetail {
  query?: string;
}

export function openResearchAssistant(query?: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<OpenAssistantDetail>(ASSISTANT_OPEN_EVENT, {
      detail: query ? { query } : {},
    }),
  );
}

export function warmUpResearchAssistant(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(ASSISTANT_WARMUP_EVENT));
}

export function toggleTheme(): "light" | "dark" {
  if (typeof document === "undefined") return "light";
  const root = document.documentElement;
  const isCurrentlyDark =
    root.getAttribute("data-theme") === "dark" ||
    root.classList.contains("dark");
  const next: "light" | "dark" = isCurrentlyDark ? "light" : "dark";
  root.setAttribute("data-theme", next);
  root.classList.toggle("dark", next === "dark");
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  return next;
}
