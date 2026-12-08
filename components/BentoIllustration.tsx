/**
 * Top-down 便當 with kcal tags pinned to three dishes. The numbers come from the
 * demo scan in lib/demo.ts, so the picture shows what a real result looks like.
 */
// Illustration-only palette: food colors that appear nowhere else in the UI.
const FOOD_COLORS = {
  "--food-tray": "#4a3427",
  "--food-well": "#5c4334",
  "--food-rice": "#fbf7ef",
  "--food-grain": "#e9e1d2",
  "--food-chicken": "#c9773a",
  "--food-chicken-dark": "#9c5524",
  "--food-bone": "#f3e7d3",
  "--food-greens": "#6f9a4a",
  "--food-greens-light": "#9cc06d",
  "--food-tofu": "#b78449",
} as React.CSSProperties;

export function BentoIllustration() {
  return (
    <div className="relative mx-auto aspect-[32/26] w-full max-w-[22rem]" style={FOOD_COLORS}>
      <svg viewBox="0 0 320 260" className="h-full w-full" aria-hidden>
        <rect x="14" y="24" width="292" height="212" rx="30" fill="var(--food-tray)" />
        {/* rice */}
        <rect x="28" y="38" width="158" height="184" rx="20" fill="var(--food-well)" />
        <rect x="34" y="44" width="146" height="172" rx="16" fill="var(--food-rice)" />
        {Array.from({ length: 34 }, (_, i) => {
          const x = 46 + ((i * 37) % 124);
          const y = 56 + ((i * 53) % 150);
          return (
            <ellipse
              key={i}
              cx={x}
              cy={y}
              rx="4"
              ry="2"
              fill="var(--food-grain)"
              transform={`rotate(${(i * 47) % 180} ${x} ${y})`}
            />
          );
        })}
        {/* braised tofu on the rice */}
        <rect x="120" y="160" width="34" height="30" rx="6" fill="var(--food-tofu)" transform="rotate(-8 137 175)" />
        <rect x="142" y="172" width="30" height="28" rx="6" fill="var(--food-tofu)" transform="rotate(10 157 186)" />
        {/* chicken leg */}
        <rect x="196" y="38" width="96" height="104" rx="20" fill="var(--food-well)" />
        <path
          d="M214 112c-10-22 4-52 30-58 24-6 40 12 34 32-5 17-24 26-40 30l-6 2c-8 3-14 1-18-6z"
          fill="var(--food-chicken)"
        />
        <path d="M222 100c6 4 16 3 24-2M236 80c8 0 16-4 22-10" stroke="var(--food-chicken-dark)" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="203" y="112" width="22" height="9" rx="4.5" fill="var(--food-bone)" transform="rotate(-38 214 116)" />
        <circle cx="203" cy="124" r="6" fill="var(--food-bone)" />
        {/* cabbage */}
        <rect x="196" y="150" width="96" height="72" rx="20" fill="var(--food-well)" />
        <circle cx="222" cy="178" r="16" fill="var(--food-greens)" />
        <circle cx="248" cy="170" r="15" fill="var(--food-greens-light)" />
        <circle cx="268" cy="190" r="15" fill="var(--food-greens)" />
        <circle cx="236" cy="198" r="14" fill="var(--food-greens-light)" />
      </svg>

      <Tag kcal={350} name="白飯" x="26%" y="34%" />
      <Tag kcal={430} name="炸雞腿" x="76%" y="12%" />
      <Tag kcal={60} name="高麗菜" x="78%" y="68%" />
    </div>
  );
}

function Tag({ kcal, name, x, y }: { kcal: number; name: string; x: string; y: string }) {
  return (
    <span
      className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
      style={{ left: x, top: y }}
    >
      <span className="whitespace-nowrap rounded-full bg-card px-3 py-1 text-sm font-semibold shadow-md tabular-nums">
        {kcal} kcal <span lang="zh-Hant" className="font-normal text-muted">{name}</span>
      </span>
      <span aria-hidden className="h-5 w-px bg-card" />
      <span aria-hidden className="h-2.5 w-2.5 rounded-full border-2 border-card bg-accent" />
    </span>
  );
}
