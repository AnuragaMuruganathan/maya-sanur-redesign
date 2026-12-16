import Image from "next/image";

const DIM: Record<string, [number, number]> = {
  aerial: [1920, 1080], "aerial-m": [900, 506], beach: [907, 524], lagoon: [907, 524], flight: [907, 524],
  spa: [600, 570], yoga: [600, 570], fitness: [600, 570], "pool-m": [900, 429], map: [659, 666], shoreline: [899, 228],
  "wedding-lawn": [1763, 600], "pool-dusk": [1763, 600], "meeting-wide": [1763, 600],
};
export default function Pic({ name, alt, className }: { name: string; alt: string; className?: string }) {
  const [w, h] = DIM[name] ?? [960, 595];
  return <Image src={`/img/${name}.webp`} alt={alt} width={w} height={h} className={className} loading="lazy" decoding="async" />;
}
