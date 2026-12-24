/* eslint-disable @next/next/no-img-element -- ImageResponse renders plain <img>, not next/image. */
import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { TYPE_LABELS } from "@/lib/quotes/types";
import type { QuoteView } from "@/lib/quotes/views";
import { fullTagline, site } from "@/lib/site";

type CardFormat = "og" | "post" | "story";

export const CARD_SIZES: Record<CardFormat, { width: number; height: number }> = {
  og: { width: 1200, height: 630 },
  post: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
};

export const IMAGE_CACHE_CONTROL = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800";

const fontsDir = join(process.cwd(), "assets/fonts");
const [display, body, bodyExt, bodyBold] = await Promise.all([
  readFile(join(fontsDir, "dela-gothic-one-latin-400-normal.woff")),
  readFile(join(fontsDir, "zen-kaku-gothic-new-latin-500-normal.woff")),
  readFile(join(fontsDir, "zen-kaku-gothic-new-latin-ext-500-normal.woff")),
  readFile(join(fontsDir, "zen-kaku-gothic-new-latin-700-normal.woff")),
]);

const fonts = [
  { name: "Dela", data: display, weight: 400 as const, style: "normal" as const },
  { name: "Zen", data: body, weight: 500 as const, style: "normal" as const },
  { name: "Zen", data: bodyExt, weight: 500 as const, style: "normal" as const },
  { name: "Zen", data: bodyBold, weight: 700 as const, style: "normal" as const },
];

const INK = "#0d0c0b";
const BONE = "#f0ece6";
const BONE_DIM = "#b8b0a5";
const EMBER = "#e2683c";

/** Smaller type for longer quotes, so every quote fits without cutting a word. */
function quoteFontSize(text: string, format: CardFormat): number {
  const scale = { og: [54, 44, 36, 30, 26], post: [66, 56, 46, 38, 32], story: [76, 64, 54, 44, 38] }[format];
  const length = text.length;
  if (length <= 60) return scale[0]!;
  if (length <= 110) return scale[1]!;
  if (length <= 180) return scale[2]!;
  if (length <= 260) return scale[3]!;
  return scale[4]!;
}

function Brand({ size }: { size: number }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        padding: `${size * 0.45}px ${size * 0.9}px`,
        borderRadius: 999,
        background: BONE,
        color: INK,
        fontFamily: "Dela",
        fontSize: size,
        letterSpacing: 1,
        boxShadow: `${size * 0.22}px ${size * 0.22}px 0 0 ${EMBER}`,
      }}
    >
      {site.name.toUpperCase()}
    </div>
  );
}

type Props = { quote: QuoteView | null; still: string | null; format: CardFormat };

function Card({ quote, still, format }: Props) {
  const { width, height } = CARD_SIZES[format];
  const isOg = format === "og";
  const pad = isOg ? 64 : 84;
  const bar = isOg ? 30 : 56;
  const accent = quote?.accent ?? "#f2a541";

  const hideText = !quote || quote.spoiler;
  const text = hideText
    ? quote
      ? "This one has a spoiler. Open the link to read it."
      : fullTagline
    : quote.text;
  const size = quoteFontSize(text, format);

  return (
    <div
      style={{
        width,
        height,
        display: "flex",
        position: "relative",
        background: INK,
        color: BONE,
        fontFamily: "Zen",
      }}
    >
      {still ? (
        <img
          src={still}
          alt=""
          width={width}
          height={isOg ? height : Math.round(height * 0.62)}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width,
            height: isOg ? height : Math.round(height * 0.62),
            objectFit: "cover",
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            top: 0, left: 0, right: 0, bottom: 0,
            display: "flex",
            backgroundImage: `radial-gradient(circle at 72% 22%, ${accent}66 0%, ${INK}00 55%), radial-gradient(circle at 10% 90%, ${accent}38 0%, ${INK}00 60%)`,
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          top: 0, left: 0, right: 0, bottom: 0,
          display: "flex",
          backgroundImage: isOg
            ? "linear-gradient(180deg, rgba(13,12,11,0.35) 0%, rgba(13,12,11,0.5) 38%, rgba(13,12,11,0.93) 78%)"
            : "linear-gradient(180deg, rgba(13,12,11,0.2) 0%, rgba(13,12,11,0.35) 35%, rgba(13,12,11,0.97) 62%, rgba(13,12,11,1) 100%)",
        }}
      />
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: bar, display: "flex", background: INK }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: bar, display: "flex", background: INK }} />

      <div style={{ position: "absolute", left: pad, top: bar + (isOg ? 26 : 44), display: "flex" }}>
        <Brand size={isOg ? 22 : 30} />
      </div>

      <div
        style={{
          position: "absolute",
          left: pad,
          right: pad,
          bottom: bar + (isOg ? 40 : 150),
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
        }}
      >
        <div style={{ display: "flex", fontSize: size, lineHeight: 1.3, fontWeight: 500, justifyContent: "center" }}>
          <span style={{ color: EMBER, marginRight: size * 0.15 }}>“</span>
          {text}
          <span style={{ color: EMBER, marginLeft: size * 0.1 }}>”</span>
        </div>
        {quote ? (
          <div
            style={{
              display: "flex",
              marginTop: isOg ? 22 : 40,
              fontSize: isOg ? 26 : 34,
              color: BONE_DIM,
              gap: 14,
              alignItems: "center",
            }}
          >
            <span style={{ color: BONE }}>— {quote.character}</span>
            <span>·</span>
            <span>
              {quote.title} ({quote.year})
            </span>
            <span
              style={{
                display: "flex",
                fontSize: isOg ? 16 : 22,
                border: `1px solid rgba(240,236,230,0.3)`,
                borderRadius: 999,
                padding: isOg ? "3px 12px" : "4px 16px",
                letterSpacing: 2,
              }}
            >
              {TYPE_LABELS[quote.type].toUpperCase()}
            </span>
          </div>
        ) : null}
      </div>

      {!isOg ? (
        <div
          style={{
            position: "absolute",
            left: pad,
            right: pad,
            bottom: bar + 44,
            display: "flex",
            justifyContent: "center",
            fontSize: 28,
            color: BONE_DIM,
          }}
        >
          {fullTagline}
        </div>
      ) : null}
    </div>
  );
}

export function renderQuoteCard(
  quote: QuoteView | null,
  still: string | null,
  format: CardFormat,
  headers?: Record<string, string>,
): ImageResponse {
  return new ImageResponse(<Card quote={quote} still={still} format={format} />, {
    ...CARD_SIZES[format],
    fonts,
    headers,
  });
}
