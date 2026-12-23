"use client";

import { motion } from "motion/react";
import { useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { copyText, quoteCitation, quoteUrl } from "@/lib/clipboard";
import type { QuoteView } from "@/lib/quotes/views";
import { useFavorites } from "@/lib/storage/favorites";
import { CheckIcon, CopyIcon, DownloadIcon, HeartIcon, LinkIcon, ShareIcon } from "./icons";

const press = { scale: 0.93 };
const spring = { type: "spring", stiffness: 500, damping: 18 } as const;

export const secondaryButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-bone/20 bg-ink/60 px-4 text-sm font-medium text-bone backdrop-blur-sm transition-colors hover:border-bone/45 hover:bg-ink/80";

function Pressable({ children, className, ...props }: React.ComponentProps<typeof motion.button>) {
  return (
    <motion.button type="button" whileTap={press} transition={spring} className={className} {...props}>
      {children}
    </motion.button>
  );
}

export function SaveButton({ quote }: { quote: QuoteView }) {
  const { has, toggle } = useFavorites();
  const saved = has(quote.id);
  return (
    <Pressable
      aria-pressed={saved}
      onClick={() => toggle(quote.id)}
      className={`${secondaryButton} ${saved ? "border-amber/60 text-amber" : ""}`}
    >
      <HeartIcon filled={saved} className="size-5" />
      {saved ? "Saved" : "Save"}
    </Pressable>
  );
}

function useFlash() {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flash = (text: string) => {
    setMessage(text);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 2200);
  };
  return [message, flash] as const;
}

function Status({ children }: { children: ReactNode }) {
  return (
    <span role="status" className="sr-only">
      {children}
    </span>
  );
}

export function CopyButton({ quote }: { quote: QuoteView }) {
  const [message, flash] = useFlash();
  return (
    <>
      <Pressable
        onClick={async () => flash((await copyText(quoteCitation(quote))) ? "Copied" : "Couldn't copy")}
        className={secondaryButton}
      >
        {message === "Copied" ? <CheckIcon className="size-5 text-amber" /> : <CopyIcon className="size-5" />}
        {message ?? "Copy"}
      </Pressable>
      <Status>{message ? `${message} the quote.` : ""}</Status>
    </>
  );
}

async function downloadShareImage(id: string, format: "post" | "story", filename: string) {
  const response = await fetch(`/q/${encodeURIComponent(id)}/share/${format}`);
  if (!response.ok) throw new Error(`Image request failed: ${response.status}`);
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

const noop = () => () => {};

/** True when the browser has a native share sheet. False during server rendering. */
function useCanShare(): boolean {
  return useSyncExternalStore(
    noop,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );
}

export function ShareButton({ quote }: { quote: QuoteView }) {
  const popoverId = useId();
  const canShare = useCanShare();
  const [message, flash] = useFlash();
  const [busy, setBusy] = useState<"post" | "story" | null>(null);

  const share = async () => {
    const url = quoteUrl(quote.id);
    const data = { title: `${quote.title} (${quote.year})`, text: quote.spoiler ? undefined : quoteCitation(quote), url };
    if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(data))) {
      try {
        await navigator.share(data);
        return true;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return true;
      }
    }
    return false;
  };

  const copyLink = async () => flash((await copyText(quoteUrl(quote.id))) ? "Link copied" : "Couldn't copy the link");

  const download = async (format: "post" | "story") => {
    setBusy(format);
    try {
      await downloadShareImage(quote.id, format, `${quote.titleSlug}-${format}.png`);
      flash("Image saved");
    } catch {
      flash("Couldn't make the image. Try again in a moment.");
    } finally {
      setBusy(null);
    }
  };

  const item =
    "flex min-h-12 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-bone hover:bg-bone/10 disabled:opacity-60";

  return (
    <>
      <Pressable popoverTarget={popoverId} className={secondaryButton}>
        <ShareIcon className="size-5" />
        Share
      </Pressable>
      <div
        id={popoverId}
        popover="auto"
        className="share-sheet m-0 mx-auto mb-[max(1rem,env(safe-area-inset-bottom))] mt-auto w-[min(22rem,calc(100vw-2rem))] rounded-3xl border border-line bg-ink-2 p-2 text-bone shadow-2xl"
      >
        <p className="slate px-3 pb-1 pt-2 text-bone-faint">Share this quote</p>
        {canShare ? (
          <button
            type="button"
            className={item}
            onClick={async () => {
              if (!(await share())) await copyLink();
            }}
          >
            <ShareIcon className="size-5 text-amber" />
            Share…
          </button>
        ) : null}
        <button type="button" className={item} onClick={copyLink}>
          <LinkIcon className="size-5 text-amber" />
          Copy link
        </button>
        <button type="button" className={item} disabled={busy !== null} onClick={() => download("post")}>
          <DownloadIcon className="size-5 text-amber" />
          {busy === "post" ? "Making the image…" : "Download image · post (4:5)"}
        </button>
        <button type="button" className={item} disabled={busy !== null} onClick={() => download("story")}>
          <DownloadIcon className="size-5 text-amber" />
          {busy === "story" ? "Making the image…" : "Download image · story (9:16)"}
        </button>
        <p aria-live="polite" className="min-h-6 px-3 pb-1 pt-1 text-xs text-amber">
          {message}
        </p>
      </div>
    </>
  );
}
