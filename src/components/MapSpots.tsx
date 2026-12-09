import { SPOTS, SPOT_RX, SPOT_RY, type SpotId } from "@/game/sim/spots";

// Placeholder headings until the owner says what each popup holds.
const TITLE: Record<SpotId, string> = { mining: "Mining", water: "Water", entry: "Entry" };

const W = SPOT_RX * 2 + 28, H = SPOT_RY * 2 + 20;

/** Green ground rings on the road, and a small popup above the one the character stands on. */
export function MapSpots({ active }: { active: SpotId | null }) {
  return (
    <>
      {SPOTS.map((s) => (
        <div key={s.id} className="map-spot pointer-events-none absolute" data-testid={`map-spot-${s.id}`} data-active={active === s.id}
          style={{ left: s.x - W / 2, top: s.y - H / 2, width: W, height: H }}>
          <svg viewBox={`${-W / 2} ${-H / 2} ${W} ${H}`} className="size-full overflow-visible" aria-hidden>
            <ellipse className="map-spot-pulse" rx={SPOT_RX} ry={SPOT_RY} />
            <ellipse className="map-spot-pulse map-spot-pulse-late" rx={SPOT_RX} ry={SPOT_RY} />
            <ellipse className="map-spot-fill" rx={SPOT_RX} ry={SPOT_RY} />
            <ellipse className="map-spot-ring" rx={SPOT_RX} ry={SPOT_RY} />
            <ellipse className="map-spot-core" rx={SPOT_RX * .45} ry={SPOT_RY * .45} />
          </svg>
        </div>
      ))}
      {SPOTS.filter((s) => s.id === active).map((s) => (
        <div key={s.id} role="status" data-testid="map-spot-popup" className="map-spot-popup pointer-events-none absolute"
          style={{ left: s.x, top: s.y - 118 }}>
          <div className="map-spot-popup-card">{TITLE[s.id]}</div>
        </div>
      ))}
    </>
  );
}
