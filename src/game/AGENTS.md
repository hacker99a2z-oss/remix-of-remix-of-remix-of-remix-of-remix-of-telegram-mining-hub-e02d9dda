# src/game rules

- road.ts combines the original dirt spans with clearing-mask.json traced along the visible inside fence rails, connected only at the visible entrance. Why: walking reaches every fence edge including the lantern corner without crossing rails or changing existing road widths.

- Both map views use the same native-size scenery asset; scenery inpainting is composited locally with a narrow feathered join while preserving surrounding landmarks. Why: removal stays seamless without shifting roads, controls or gameplay coordinates.

- The home map renders at one fixed browse scale with no zoom path: map-view.ts's browseMapScale is the only scale, and dragging is how the rest of the map is seen. The player's spot on the dirt road is persisted by loadPlayerPosition/savePlayerPosition in sim/player.ts behind a typeof window guard and applied by components in effects. Why: the sim stays testable and server-rendered markup stays identical to the client's.

- The clearing fence is not baked into the map: EnclosureFence3D draws it from FENCE_RUNS (enclosure-fence.ts) as per-span SVG layers z-indexed by ground y, and clearing-mask.json is clipped to stay inside it. Why: a 3D fence that can occlude the player and move without repainting the map.
- road-mask.json is the smoothed road outline that the repainted map's dark road border was drawn from (cuts at the workers kept). Why: the visible edge and the walking limit are the same line.
- Live on-map balances read useNenoBalance; CoinCrate may use an explicit display-only preview amount without crediting accounts. Why: temporary visual previews must not change saved balances.
- Solid props in the clearing live in sim/obstacles.ts: each exports its sprite box, ground footprint and depth line; road.ts carves the footprints out of the clearing spans only, and the components read their placement and z-index from there. Why: moving a prop moves its walking limit and draw order with it, and dirt-road widths stay untouched.
- Green standing spots live in pure sim/spots.ts (positions, ring size, spotAt); PlayerCharacter reports the spot under the feet through onSpotChange only when it changes, GameMap holds it, and MapSpots draws the rings and the popup in world space. Why: one stepper decides, and panning cannot detach a popup from its ring.
