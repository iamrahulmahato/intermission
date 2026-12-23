"use client";

/** Copies text, falling back to a hidden textarea where the Clipboard API is missing. */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

export function quoteCitation(quote: { text: string; character: string; title: string; year: number }): string {
  return `“${quote.text}”\n— ${quote.character}, ${quote.title} (${quote.year})`;
}

export function quoteUrl(id: string): string {
  return new URL(`/q/${encodeURIComponent(id)}`, window.location.origin).toString();
}
