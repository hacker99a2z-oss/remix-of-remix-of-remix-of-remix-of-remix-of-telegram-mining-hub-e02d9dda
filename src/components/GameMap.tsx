import { useCallback, useEffect, useRef, useState } from "react";
import { MachineDrumLever } from "./MachineDrumLever";
import { WaterPumpControl } from "./WaterPumpControl";
import { PlayerCharacter } from "./PlayerCharacter";
import { PlayerJoystick } from "./PlayerJoystick";
import { CarPedals } from "./CarPedals";
import { TabBar } from "./TabBar";
import { ReferPage } from "./ReferPage";
import { TaskPage } from "./TaskPage";
import { WithdrawPage } from "./WithdrawPage";
import { MiningCoins } from "./MiningCoins";
import { TelegramProfile } from "./TelegramProfile";
import { PlayerAccount } from "./PlayerAccount";
import type { MoveInput } from "@/game/sim/player";
import { EnclosureFence3D } from "@/components/EnclosureFence3D";
import { CoinCrate } from "@/components/CoinCrate";
import { ComeHereSign } from "@/components/ComeHereSign";
import { EntrySign } from "@/components/EntrySign";
import { MapSpots } from "@/components/MapSpots";
import type { SpotId } from "@/game/sim/spots";
import { RaceStart } from "@/components/RaceStart";
import { F1Car } from "@/components/F1Car";
import { DriveView3D } from "@/components/DriveView3D";
import { createCar } from "@/game/sim/car";
import mapImage from "@/assets/mining-map-smooth-road.png.asset.json";
import { MiningAttendant } from './MiningAttendant';
import { WaterKeeper } from './WaterKeeper';
import { createMiningRuntime } from '@/game/sim/mining-runtime';
import { TransformWrapper, TransformComponent, type ReactZoomPanPinchRef } from 'react-zoom-pan-pinch';
import { Button } from '@/components/ui/button';
import { browseMapScale, centerMapOn, followMapPlayer } from '@/game/map-view';
import { loadPlans, plans } from '@/game/plans';

// Map world size in px; the map is shown at one fixed scale, a little larger than the screen.
const WORLD_WIDTH = 1882;
const WORLD_HEIGHT = 1671;
const WORLD = { width: WORLD_WIDTH, height: WORLD_HEIGHT };

export function GameMap() {
  const viewRef = useRef<HTMLDivElement>(null);
  const zoomRef = useRef<ReactZoomPanPinchRef>(null);
  const gesture = useRef(false);
  // The map cannot be zoomed: one fixed scale, a little larger than the screen, so the
  // whole map is reached by dragging it around.
  const [browse, setBrowse] = useState(1);
  const playerInput = useRef<MoveInput>({ x: 0, y: 0 });
  const followRef = useRef<((x: number, y: number, heading?: number) => void) | null>(null);
  const cameraRef = useRef<HTMLDivElement>(null);
  const runtime = useRef(createMiningRuntime());
  const carRef = useRef(createCar());
  const [driving, setDriving] = useState(false);
  const [tab, setTab] = useState<"refer" | "home" | "task" | "withdraw">("home");
  // Refer and Task are full-screen pages: the map, the profile plank and the joystick
  // all step aside while one of them is open.
  const fullPage = tab === "refer" || tab === "task" || tab === "withdraw";
  const drivingRef = useRef(false);
  const idleInput = useRef<MoveInput>({ x: 0, y: 0 });
  // Car: joystick only steers; pedals set throttle (-1 gas forward, +1 reverse).
  const pedal = useRef(0);
  const carInput = useRef<MoveInput>({ get x() { return playerInput.current.x; }, get y() { return pedal.current; } } as MoveInput);
  const toggleDriving = () => { drivingRef.current = !drivingRef.current;
    if (!drivingRef.current) { const c = carRef.current; const api = zoomRef.current; if (api) { const v = viewRef.current!; void api.setTransform(v.clientWidth / 2 - c.x, v.clientHeight / 2 - c.y, api.state.scale, 0); } } playerInput.current = { x: 0, y: 0 }; pedal.current = 0; setDriving(drivingRef.current); };
  const [miningOn, setMiningOn] = useState(false);
  const changeMining = useCallback((on: boolean) => { runtime.current.on = on; setMiningOn(on); }, []);
  // The green road spot the character is standing on; its popup shows only then.
  const [spot, setSpot] = useState<SpotId | null>(null);
  const [waterOn, setWaterOn] = useState(false);
  const changeWater = useCallback((on: boolean) => { runtime.current.waterOn = on; setWaterOn(on); }, []);

  // Bought plans run on the wall clock, so time spent on another tab or page still counts.
  useEffect(() => {
    loadPlans();
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      plans.tick(now - last, runtime.current.on, runtime.current.waterOn);
      last = now;
    }, 250);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const resize = () => {
      const size = { width: view.clientWidth, height: view.clientHeight };
      const next = browseMapScale(size, WORLD);
      setBrowse(next);
      const api = zoomRef.current;
      // Open on the spot the player is standing on, not on the middle of the map.
      if (api) { const { x, y } = centerMapOn(size, WORLD, next, runtime.current.player); void api.setTransform(x, y, next, 0); }
    };
    followRef.current = (x, y, heading) => {
      const api = zoomRef.current;
      if (heading !== undefined) {
        // Follow camera: no world rotation; the view leads ahead of the car so it is seen from behind.
        if (!api) return;
        const w = view.clientWidth, h = view.clientHeight, sc = api.state.scale, lead = Math.min(w, h) * .28;
        const cx = x + Math.sin(heading) * lead / sc, cy = y - Math.cos(heading) * lead / sc;
        const { positionX, positionY } = api.state;
        const tx = w / 2 - cx * sc, ty = h / 2 - cy * sc;
        void api.setTransform(positionX + (tx - positionX) * .12, positionY + (ty - positionY) * .12, sc, 0);
        return;
      }
      if (!api || gesture.current) return;
      const { positionX, positionY, scale } = api.state;
      const next = followMapPlayer({ x: positionX, y: positionY, scale }, { width: view.clientWidth, height: view.clientHeight }, WORLD, { x, y });
      if (Math.abs(next.x - positionX) > .01 || Math.abs(next.y - positionY) > .01) {
        void api.setTransform(next.x, next.y, scale, 0);
      }
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(view);
    return () => {
      followRef.current = null;
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={viewRef}
      data-testid="game-map"
      className="fixed inset-0 cursor-grab touch-none overflow-hidden bg-background select-none active:cursor-grabbing"
    >
      <div ref={cameraRef} className="absolute inset-0" data-testid="map-camera">
      <TransformWrapper
        ref={zoomRef}
        initialScale={1}
        minScale={browse}
        maxScale={browse}
        centerZoomedOut
        disablePadding
        wheel={{ disabled: true }}
        limitToBounds={!driving}
        panning={{ excluded: ['button'], disabled: driving }}
        pinch={{ disabled: true }}
        doubleClick={{ disabled: true }}
        onPanningStart={() => { gesture.current = true; }}
        onPanningStop={() => { gesture.current = false; }}
      >
      <TransformComponent wrapperClass="map-zoom-viewport" contentClass="map-zoom-content">
      <div
        data-testid="map-world"
        className="relative shrink-0"
        // --map-inv undoes the map's scale for small labels that must stay readable at any screen size.
        style={{ width: WORLD_WIDTH, height: WORLD_HEIGHT, '--map-inv': 1 / browse } as React.CSSProperties}
        onMouseDownCapture={event => {
          if (event.target instanceof Element && event.target.closest('button, [data-map-control]')) event.stopPropagation();
        }}
        onTouchStartCapture={event => {
          if (event.target instanceof Element && event.target.closest('button, [data-map-control]')) event.stopPropagation();
        }}
      >
        <img
          src={mapImage.url}
          alt="Gold mine, water pond and winding race track with an open green infield"
          draggable={false}
          fetchPriority="high"
          className="pointer-events-none absolute top-0 left-0"
          width={WORLD_WIDTH}
          height={WORLD_HEIGHT}
        />
        <EnclosureFence3D />
        <CoinCrate />
        <ComeHereSign />
        <EntrySign />
        <MapSpots active={driving ? null : spot} />
        <RaceStart />
        <F1Car input={carInput} active={drivingRef} follow={followRef} carRef={carRef} />
        <MachineDrumLever on={miningOn} onChange={changeMining} miner={runtime} />
        <MiningCoins />
        <WaterPumpControl on={waterOn} onChange={changeWater} runtime={runtime} />
        <PlayerCharacter disabled={driving} input={driving ? idleInput : playerInput} follow={followRef} runtime={runtime} onMiningChange={changeMining} onWaterChange={changeWater} onSpotChange={setSpot} />
        <MiningAttendant runtime={runtime} />
        <WaterKeeper runtime={runtime} />
      </div>
      </TransformComponent>
      </TransformWrapper>
      </div>
      {driving && <DriveView3D carRef={carRef} input={carInput} active={drivingRef} />}
      {!driving && !fullPage && <TelegramProfile />}
      {!driving && !fullPage && <PlayerAccount />}
      {!driving && tab === "refer" && <ReferPage />}
      {!driving && tab === "task" && <TaskPage />}
      {!driving && tab === "withdraw" && <WithdrawPage />}
      <Button data-map-control className={`absolute right-4 z-50 ${fullPage && !driving ? "hidden" : ""} ${driving ? "top-56" : ""} shadow-md`} style={driving ? undefined : { bottom: "calc(env(safe-area-inset-bottom, 0px) + 104px)" }} variant={driving ? "secondary" : "default"} onClick={toggleDriving}>
        {driving ? "গাড়ি থেকে নামো" : "গাড়ি চালাও"}
      </Button>
      {!fullPage && <PlayerJoystick key={driving ? 'steer' : 'walk'} input={playerInput} horizontal={driving} />}
      {driving && <CarPedals pedal={pedal} />}
      {!driving && <TabBar onTabChange={setTab} />}
    </div>
  );
}
