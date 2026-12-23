/**
 * Pop (a popcorn bucket) and Fizz (a soda cup) on a couch, lit by a screen
 * just out of frame. They blink, munch, and sip. Decorative only.
 */
export function PopAndFizz({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 220" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="pf-beam" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#9ec9ff" stopOpacity="0.34" />
          <stop offset="1" stopColor="#9ec9ff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="pf-bucket">
          <path d="M150 96h60l-7 56h-46z" />
        </clipPath>
      </defs>

      {/* Light from the screen */}
      <path className="glow" d="M0 62v118l250 34V30z" fill="url(#pf-beam)" />
      <rect x="-46" y="70" width="80" height="64" rx="8" fill="#0a0a0a" stroke="#9ec9ff" strokeOpacity="0.5" />

      {/* Couch */}
      <rect x="112" y="86" width="232" height="72" rx="24" fill="#2e4a3c" />
      <rect x="100" y="140" width="252" height="40" rx="14" fill="#36574a" />
      <rect x="92" y="116" width="34" height="64" rx="14" fill="#2b4538" />
      <rect x="326" y="116" width="34" height="64" rx="14" fill="#2b4538" />
      <rect x="112" y="180" width="10" height="12" rx="2" fill="#1d2f26" />
      <rect x="330" y="180" width="10" height="12" rx="2" fill="#1d2f26" />

      {/* Pop */}
      <g>
        <g clipPath="url(#pf-bucket)">
          <rect x="150" y="96" width="60" height="56" fill="#f0ece6" />
          <rect x="152" y="96" width="9" height="56" fill="#e2683c" />
          <rect x="169" y="96" width="9" height="56" fill="#e2683c" />
          <rect x="186" y="96" width="9" height="56" fill="#e2683c" />
          <rect x="203" y="96" width="9" height="56" fill="#e2683c" />
        </g>
        <g fill="#f6e7c8">
          <circle cx="157" cy="93" r="8" />
          <circle cx="170" cy="88" r="9" />
          <circle cx="184" cy="86" r="9" />
          <circle cx="197" cy="89" r="8.5" />
          <circle cx="207" cy="94" r="7" />
          <circle cx="177" cy="95" r="7" />
          <circle cx="192" cy="96" r="6" />
        </g>
        <g className="blink">
          <ellipse cx="171" cy="117" rx="6" ry="7" fill="#fff" />
          <ellipse cx="190" cy="117" rx="6" ry="7" fill="#fff" />
          <circle cx="169.5" cy="118" r="3" fill="#191a2c" />
          <circle cx="188.5" cy="118" r="3" fill="#191a2c" />
        </g>
        <path d="M176 132q4.5 3.5 9 0" stroke="#191a2c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <g stroke="#191a2c" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M165 152l-4 20-8 4" />
          <path d="M195 152l3 20 8 4" />
          <path d="M206 124l10-10" />
        </g>
        <circle className="hop" cx="218" cy="110" r="4.5" fill="#f6e7c8" />
      </g>

      {/* Fizz */}
      <g className="sip">
        <path d="M241 92h50l-6 60h-38z" fill="#8e7cc3" />
        <path d="M244 120h44l-1.2 12h-41.6z" fill="#7a69b0" />
        <rect x="237" y="84" width="58" height="10" rx="5" fill="#b9ade8" />
        <path d="M276 86l7-34q2-6 9-6h8" stroke="#e8ddff" strokeWidth="6" fill="none" strokeLinecap="round" />
        <g className="blink">
          <ellipse cx="257" cy="110" rx="6" ry="7" fill="#fff" />
          <ellipse cx="275" cy="110" rx="6" ry="7" fill="#fff" />
          <circle cx="255.5" cy="112" r="3" fill="#191a2c" />
          <circle cx="273.5" cy="112" r="3" fill="#191a2c" />
        </g>
        <path d="M250 104.5h14M268 104.5h14" stroke="#8e7cc3" strokeWidth="5" strokeLinecap="round" />
        <path d="M262 126q4 2.5 8 0" stroke="#191a2c" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <g stroke="#191a2c" strokeWidth="3" strokeLinecap="round" fill="none">
          <path d="M252 152l-3 20-8 4" />
          <path d="M279 152l3 20 8 4" />
          <path d="M290 106l8-12" />
        </g>
      </g>
    </svg>
  );
}
