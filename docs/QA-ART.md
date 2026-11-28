# Art integration QA

Reviewed `src/main.ts`, `src/art.ts`, and the supplied `public/inspiratie.png` against the current game composition.

## Verified

- The six `locations` entries align with the artwork anchors exactly (allowing normal decimal rounding): home `(210, 250)`, school `(600, 180)`, market `(980, 300)`, clothes `(230, 560)`, bank `(650, 580)`, and cinema `(990, 580)` in the `1200 × 780` map viewBox.
- Main places the visible labels six percentage points below each building center. This is intentional: the labels sit over the building entrance/lower façade rather than hiding the roof silhouette.
- Main avatar swatches are valid six-digit hex colours, and the style/accessory values are within the art module allowlists.
- Hairstyle meanings now match the creator controls: style `0` is short, style `1` is bob, and style `2` is bun. Style `3` remains an extra curly/puff option for future content.
- The purchased headphones path maps back to the supported `headphones` accessory.
- The supplied inspiration image is `1672 × 941` (aspect `1.78`). Its four panels are arranged as a 2 × 2 grid, so `background-size: 200% 200%` plus `background-position: top left` produces an approximately `836 × 470.5` hero crop, also aspect `1.78`. A 16:9 illustration window is therefore the correct fit.
- Town, interiors, and avatar art share the cream/mint/lavender/coral/plum palette and remain visually coherent when the place dialog overlays the town.
- TypeScript validation passes with `npx tsc --noEmit`.

## SVG fragment safety fix

The original avatar SVG repeated generic `a-shadow` and `a-shirt` IDs. Main renders four avatars simultaneously in the town and another inside an open place dialog, so repeated document IDs were invalid and could make fragment references resolve to another avatar in some browsers.

Avatar definitions are now namespaced with a deterministic hash of the sanitized look and requested size. In the current town composition, header, player, NPC, and dialog avatars therefore have unique filter and gradient IDs without introducing unstable random output. Town and interior definitions already use separate names (`sky`, `grass`, `road`, `water`, `shadow` versus `iw`, `floor`, `is`) and only one interior is mounted at a time.

## Follow-up observations for main/CSS

- Decorative avatar SVGs currently expose `role="img"` and `aria-label="Avatar Până Vineri"`. The mini avatar inside the player button, both decorative NPCs, and the interior player may create repetitive screen-reader announcements. Their containing elements should receive `aria-hidden="true"`; keep the creator preview or inventory avatar exposed where the picture carries meaning.
- The symbol spans inside place buttons (`⌂`, `▤`, and similar) should be `aria-hidden="true"`, leaving the destination name as the accessible label.
- The town SVG itself has an image label while the enclosing section is also labelled `Oraș interactiv`. This is acceptable, but making the town SVG decorative would produce a quieter reading order because the six real controls already describe the map.
- The menu hero crop should use a `16 / 9` aspect ratio and `background-repeat: no-repeat`. A one-pixel divider from the supplied 2 × 2 sheet may appear at the far right or bottom under fractional resizing; clipping the illustration window and using a tiny scale such as `background-size: 200.4% 200.4%` is a safe fallback if visual QA reveals a seam.
- Pointer placement and keyboard placement use slightly different vertical conventions intentionally: button labels are at `anchor + 6%`, while the walking character stops at `anchor + 10%`, close to each entrance.

## Screenshot checklist

When the complete CSS is ready, capture and inspect:

1. Menu at desktop width: top-left source panel fills the hero window with no center divider visible.
2. Creator: all three labelled hairstyles visibly differ and match their names; skin/hair/shirt swatches update immediately.
3. Town: six labels sit below their matching façades and none overlap the fountain or player start point.
4. Open place dialog: the correct wide interior appears, the player remains readable, and SVG shadows/gradients still render correctly with the town behind it.
5. Narrow viewport: map labels remain reachable and dialogs do not crop the player or primary action.

## Screenshot results

Captured the complete menu → creator → home budget → town → school flow at `1365 × 900` and `390 × 844` in `work/qa-art/`. Both runs completed with no page errors or console errors.

- **Menu:** the supplied top-left panel crops cleanly at both sizes. No grid divider or unwanted neighboring panel is visible. The rounded cream frame and caption visually integrate the raster reference with the site.
- **Creator:** avatar, form, swatches, hairstyle chips, and accessory chips remain legible at both sizes. The selected short hairstyle reads as short rather than a bun, and headphones remain visible on light and dark hair.
- **Town:** all six labels remain attached to their intended building. The fountain is unobstructed, NPCs remain distinct from destination controls, and no filter/gradient collision is visible with four avatars mounted at once. Mobile correctly places the world before the mission panel.
- **School:** desktop uses a balanced art/content split and mobile stacks them without losing the close control or answer choices. The actual lesson state was captured after receiving the budget, confirming that the art remains stable when question content replaces the prerequisite message.
- **Potential desktop CSS correction:** at `1365 × 900`, the bottom dock begins around the final 27 pixels of the viewport and its labels are clipped. The map and art are otherwise fully visible. The world panel/game-body height should reserve the dock height or allow the panel to scroll so the complete dock remains reachable without browser zoom.
- **Potential mobile CSS polish:** the interior caption overlays the compact school illustration. It is readable on the pale wall but visually crowded beside the clock. A subtle translucent cream backing, slightly smaller caption width, or moving the caption below the artwork would improve separation.
- The mobile creator screenshot ends just as the primary button begins because the form is intentionally scrollable; this is not content clipping inside the page.
