/**
 * The arithmetic behind the services marquee.
 *
 * Kept out of the component so the two rules that are easy to get subtly wrong
 * — wrapping a looping track in *both* directions, and deciding when a gesture
 * is a horizontal drag rather than a page scroll — can be tested directly
 * instead of by dragging a mouse around.
 */

/**
 * Fold a free-running offset back into one set's width.
 *
 * The track holds two identical copies of the services, so translating by 0 and
 * by exactly `-setWidth` show the same pixels: folding between those two values
 * is invisible. That is what makes the loop seamless, and — because this maps
 * positive offsets too — it keeps working when a visitor drags the track
 * *backwards*, which the old CSS animation could not do at all.
 *
 * Returns a value in `(-setWidth, 0]`.
 */
export function wrapOffset(value: number, setWidth: number): number {
  if (!(setWidth > 0) || !Number.isFinite(value)) return 0;
  // `-(((-v % w) + w) % w)` rather than `v % w`: JS keeps the sign of the
  // dividend, so a positive drag would otherwise fold to a positive offset and
  // reveal the gap before the first card.
  return -(((-value % setWidth) + setWidth) % setWidth);
}

/**
 * Pixels per second for one full pass of the set.
 *
 * Expressed as a duration rather than a speed so it stays pinned to the 55s the
 * CSS animation used, whatever the cards end up measuring.
 */
export function scrollSpeed(setWidth: number, loopSeconds: number): number {
  if (!(setWidth > 0) || !(loopSeconds > 0)) return 0;
  return setWidth / loopSeconds;
}

/**
 * Exponential decay, framerate-independent.
 *
 * `halfLifeSeconds` is how long the throw takes to lose half its speed, so the
 * feel is the same on a 60Hz and a 120Hz screen — multiplying by a per-frame
 * constant would make momentum travel twice as far on the latter.
 */
export function decayVelocity(
  velocity: number,
  deltaSeconds: number,
  halfLifeSeconds: number,
): number {
  if (!Number.isFinite(velocity) || deltaSeconds <= 0) return velocity;
  return velocity * Math.pow(0.5, deltaSeconds / halfLifeSeconds);
}

/**
 * Eased 0 → 1 factor for picking the drift back up.
 *
 * Applied to the *speed*, never to the position, so resuming cannot move the
 * track: at `elapsed = 0` the speed is zero and the offset is exactly where the
 * visitor left it. Ease-out cubic, so it leaves rest gently and arrives at full
 * speed without a visible corner.
 */
export function resumeRamp(elapsedMs: number, durationMs: number): number {
  if (!(durationMs > 0)) return 1;
  const t = Math.min(1, Math.max(0, elapsedMs / durationMs));
  return 1 - Math.pow(1 - t, 3);
}

/**
 * What a pointer gesture has turned out to be, once it has moved far enough to
 * tell. `pending` means keep watching — committing early is what steals a
 * vertical page scroll on a touch screen.
 */
export type GestureAxis = "pending" | "horizontal" | "vertical";

export function gestureAxis(
  dx: number,
  dy: number,
  threshold: number,
): GestureAxis {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (Math.max(absX, absY) < threshold) return "pending";
  // Ties go to vertical: on a touch screen letting the page scroll is the
  // safer wrong answer.
  return absX > absY ? "horizontal" : "vertical";
}
