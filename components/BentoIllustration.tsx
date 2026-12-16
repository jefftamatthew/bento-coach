import Image from "next/image";

/**
 * Top-down 便當 illustration (public/images/bento.svg, a vector trace) with kcal tags pinned to three dishes.
 * The numbers come from the first demo scan in lib/demo.ts, so the picture shows what a real
 * result looks like.
 */
export function BentoIllustration() {
  return (
    <div className="relative mx-auto aspect-[678/918] h-[21rem] max-h-[46vh]">
      <Image
        src="/images/bento.svg"
        alt=""
        width={678}
        height={918}
        unoptimized
        preload
        className="h-full w-full drop-shadow-lg"
      />

      <Tag kcal={400} name="炸豬排" x="30%" y="24%" />
      <Tag kcal={150} name="玉子燒" x="80%" y="6%" />
      <Tag kcal={350} name="白飯" x="20%" y="78%" />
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
