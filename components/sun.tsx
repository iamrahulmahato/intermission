/** The low sun disc with sunset stripes cut out of its lower half. Decorative. */
export function Sun({ id = "sun", color = "#e2683c", className = "" }: { id?: string; color?: string; className?: string }) {
  const stripes = [112, 126, 139, 151, 162, 172, 181, 189, 196];
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true" focusable="false">
      <defs>
        <mask id={`${id}-mask`}>
          <rect width="200" height="200" fill="#fff" />
          {stripes.map((y, i) => (
            <rect key={y} x="0" y={y} width="200" height={1.6 + i * 0.75} fill="#000" />
          ))}
        </mask>
        <radialGradient id={`${id}-fill`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#f2a541" />
          <stop offset="0.55" stopColor={color} />
          <stop offset="1" stopColor="#b8452a" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="100" r="100" fill={`url(#${id}-fill)`} mask={`url(#${id}-mask)`} />
    </svg>
  );
}
