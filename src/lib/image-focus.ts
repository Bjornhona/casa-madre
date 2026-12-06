/**
 * The CSS half of Sanity's hotspot & crop.
 *
 * Two mechanisms crop an image on this site and only one of them knows about
 * the editor's choice:
 *
 *   1. The image URL (`urlFor`) — given a full image object AND a target width
 *      and height, @sanity/image-url emits a `rect` that honours both crop and
 *      hotspot. Correct, but it bakes in ONE aspect ratio.
 *   2. CSS `object-fit: cover` — crops whatever arrives to the container's real
 *      aspect ratio, which on this site changes with the viewport. It defaults
 *      to `object-position: 50% 50%`, so it re-crops from the centre and throws
 *      the editor's focal point away. On the barrio hero at 390px wide only the
 *      middle 47% of the image's width survives.
 *
 * So for a container whose ratio is fluid, (1) must stop deciding the final
 * ratio — ask the URL builder for the crop only, with a width and no height —
 * and (2) has to be told where to look. That is this function: it maps the
 * hotspot into the *cropped* image's coordinate space (the hotspot is stored
 * relative to the original asset, but the delivered pixels are the crop) and
 * returns it as an `object-position` value.
 *
 * Containers with a fixed ratio that already matches the requested image —
 * the barrio cards — need none of this: `cover` has nothing to trim, so the
 * URL's rect is the final word. Adding an `object-position` there would be
 * harmless today and wrong the day the card ratio changes, because the rect
 * has already centred the hotspot. Don't.
 */

/** Just the parts of a Sanity image object this needs. */
export type FocusableImage = {
  hotspot?: { x: number; y: number } | null;
  crop?: { top: number; bottom: number; left: number; right: number } | null;
} | null;

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Trims a percentage to one decimal without a trailing ".0". */
const percent = (fraction: number): string =>
  `${Number((clamp01(fraction) * 100).toFixed(1))}%`;

/**
 * `object-position` for an image's hotspot, or `undefined` when it has none —
 * which leaves the CSS default of `50% 50%`, i.e. exactly today's centred
 * behaviour for the images no one has set a focal point on.
 */
export function focalObjectPosition(
  image: FocusableImage | undefined,
): string | undefined {
  const hotspot = image?.hotspot;
  if (!hotspot) return undefined;

  const { x, y } = hotspot;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;

  const crop = image?.crop;
  let focusX = x;
  let focusY = y;

  if (crop) {
    // The hotspot is stored against the original asset; the delivered image is
    // the crop. Re-base it, so panning is measured in the pixels that arrive.
    // Note this can turn a dead-centre hotspot into an off-centre focal point,
    // which is why the centred shortcut below has to come after it.
    const keptWidth = 1 - crop.left - crop.right;
    const keptHeight = 1 - crop.top - crop.bottom;

    // A crop that keeps nothing is a corrupt value, not a focal point.
    if (!(keptWidth > 0) || !(keptHeight > 0)) return undefined;

    focusX = (x - crop.left) / keptWidth;
    focusY = (y - crop.top) / keptHeight;
  }

  const position = `${percent(focusX)} ${percent(focusY)}`;
  // Dead centre is what `cover` does anyway — an editor who opened the tool
  // and left it alone shouldn't produce a redundant inline style.
  return position === "50% 50%" ? undefined : position;
}
