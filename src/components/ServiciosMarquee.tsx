"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useAnimationFrame, useMotionValue, useTransform } from "motion/react";
import { Pause, Play, type LucideIcon } from "lucide-react";
import { Section } from "@/components/ui/Section";
import { Kicker } from "@/components/ui/Kicker";
import { CTALink } from "@/components/ui/CTALink";
import { SERVICES } from "@/lib/services";
import {
  decayVelocity,
  gestureAxis,
  resumeRamp,
  scrollSpeed,
  wrapOffset,
} from "@/lib/marquee";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";

type ServiceItem = { title: string; description: string };

type Card = {
  key: string;
  slug: string;
  Icon: LucideIcon;
  title: string;
  description: string;
};

/** Seconds for one full pass of the set — the speed the CSS keyframes had. */
const LOOP_SECONDS = 55;

/**
 * When the drift comes back, by cause:
 *
 * - hover → the moment the pointer leaves, no delay;
 * - keyboard focus → the moment focus leaves the marquee, no delay;
 * - drag or swipe → `DRAG_RESUME_DELAY_MS` after the momentum settles, but
 *   only once the pointer is away; while it is still over the marquee the
 *   hover rule holds it, and leaving resumes immediately;
 * - the pause button → not until play is pressed.
 *
 * Whatever the cause, the speed eases from zero over `RESUME_EASE_MS` so the
 * track never snaps back into motion. The ease is applied to the speed, so the
 * position is continuous by construction.
 */
const DRAG_RESUME_DELAY_MS = 1000;
const RESUME_EASE_MS = 600;

/** Travel before a gesture counts as a drag rather than a tap or a page scroll. */
const DRAG_THRESHOLD = 8;

/** Light, not slippery: a throw is down to half speed this often. */
const MOMENTUM_HALF_LIFE = 0.22;

/** Below this the throw is over; leaving it to decay forever blocks the resume. */
const MOMENTUM_FLOOR = 8;

/** Fastest throw we honour, so a flick across a phone can't launch the track. */
const MAX_THROW_SPEED = 2600;

/** Breathing room when a tabbed-to card has to be brought into view. */
const FOCUS_PADDING = 24;

/**
 * Home services teaser — a slow, seamless right-to-left drift of service cards
 * that the visitor can also take hold of.
 *
 * The drift used to be a CSS keyframe animation on the track. With eight
 * services that meant waiting up to 55s for the one you wanted, and there was
 * nothing to grab: a transform animation can be paused, but it cannot be
 * steered, and it only loops in the direction it was authored in. So the
 * offset now lives in a motion value driven by one `useAnimationFrame` loop,
 * which is the only thing that writes it — auto-drift, drag and momentum are
 * three ways of changing the same number, which is what makes handing control
 * back and forth jump-free.
 *
 * The track still holds two copies of the set and `wrapOffset` folds the
 * offset into one set's width, so the seam is invisible in *both* directions.
 *
 * Under Reduced Motion none of that exists: the row becomes an ordinary
 * horizontally scrollable strip, still draggable, with nothing moving on its
 * own and no pause button to need.
 */
export function ServiciosMarquee() {
  const t = useTranslations("servicios");
  const items = t.raw("items") as ServiceItem[];
  const locale = useLocale();
  const reduce = usePrefersReducedMotion();

  const cards: Card[] = SERVICES.map((svc) => ({
    key: svc.key,
    slug: svc.slug,
    Icon: svc.icon,
    title: items[svc.index].title,
    description: items[svc.index].description,
  }));

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  /** One set's width, measured — the fold point for the loop. */
  const setWidth = useRef(0);

  /** Free-running offset. `wrapOffset` folds it only at the moment of paint. */
  const offset = useMotionValue(0);
  const x = useTransform(offset, (value) => wrapOffset(value, setWidth.current));

  const velocity = useRef(0);
  const resumeAt = useRef(0);
  const hovering = useRef(false);
  /** Keyboard focus only — a mouse click on a card must not pause anything. */
  const keyboardFocus = useRef(false);
  const dragging = useRef(false);
  /** Set once a gesture commits horizontally; swallows the click that follows. */
  const dragged = useRef(false);
  /** When the current run of drift began, for the ease-in. Null while held. */
  const rampStart = useRef<number | null>(null);
  /** A finished drag still owes its post-momentum wait. Leaving cancels it. */
  const dragDelayOwed = useRef(false);

  const [paused, setPaused] = useState(false);

  // One set is half the track. Measured rather than assumed: the card widths
  // come from the copy, which differs by locale.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || reduce) return;

    const measure = () => {
      setWidth.current = track.scrollWidth / 2;
      // Re-fold immediately: a resize can leave the offset outside the new set.
      offset.set(wrapOffset(offset.get(), setWidth.current));
    };
    measure();

    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [offset, reduce, locale]);

  /**
   * Hand the drift back.
   *
   * `delay` of 0 means "the moment this happened" — leaving the marquee, or
   * focus moving out of it. The ramp is reset either way, so every resume eases
   * in rather than snapping to full speed.
   */
  const scheduleResume = useCallback((delay = 0) => {
    resumeAt.current = delay > 0 ? performance.now() + delay : 0;
    rampStart.current = null;
  }, []);

  // The single writer. Auto-drift, momentum and the resume countdown all live
  // here, so there is never a second animation fighting this one for `offset`.
  useAnimationFrame((_, delta) => {
    if (reduce || setWidth.current <= 0) return;

    // Read the clock here rather than trusting the frame timestamp to share an
    // origin with the `performance.now()` the event handlers schedule against.
    const now = performance.now();
    const seconds = Math.min(delta, 50) / 1000; // ignore a backgrounded tab's jump

    if (velocity.current !== 0) {
      offset.set(offset.get() + velocity.current * seconds);
      velocity.current = decayVelocity(
        velocity.current,
        seconds,
        MOMENTUM_HALF_LIFE,
      );
      if (Math.abs(velocity.current) < MOMENTUM_FLOOR) {
        velocity.current = 0;
        // The wait runs from here rather than from the release, so a long throw
        // is not cut short. If the pointer left while the momentum was still
        // running it already cancelled the wait, and the drift comes straight
        // back — "leaving resumes immediately" outranks the drag delay.
        if (dragDelayOwed.current) {
          dragDelayOwed.current = false;
          scheduleResume(hovering.current ? 0 : DRAG_RESUME_DELAY_MS);
        }
      }
      return;
    }

    const held =
      paused ||
      dragging.current ||
      hovering.current ||
      keyboardFocus.current ||
      now < resumeAt.current;
    if (held) {
      rampStart.current = null;
      return;
    }

    if (rampStart.current === null) rampStart.current = now;
    const ramp = resumeRamp(now - rampStart.current, RESUME_EASE_MS);

    offset.set(
      offset.get() - scrollSpeed(setWidth.current, LOOP_SECONDS) * ramp * seconds,
    );
  });

  /* ---------------------------------------------------------------- drag */

  const start = useRef({ x: 0, y: 0, time: 0 });
  const last = useRef({ x: 0, time: 0 });
  const axis = useRef<"pending" | "horizontal" | "vertical">("pending");

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    // A second finger mid-drag would make the delta jump; ignore it.
    if (dragging.current) return;
    velocity.current = 0;
    dragged.current = false;
    axis.current = "pending";
    dragging.current = true;
    start.current = { x: event.clientX, y: event.clientY, time: event.timeStamp };
    last.current = { x: event.clientX, time: event.timeStamp };
    // Nothing to schedule: `dragging` holds the drift on its own, and the
    // countdown should start when the gesture ends, not while it is running.
    resumeAt.current = 0;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;

    if (axis.current === "pending") {
      axis.current = gestureAxis(
        event.clientX - start.current.x,
        event.clientY - start.current.y,
        DRAG_THRESHOLD,
      );
      if (axis.current === "pending") return;
      if (axis.current === "vertical") {
        // The page's gesture, not ours. `touch-action: pan-y` means the browser
        // is already scrolling; stop tracking so we don't fight it.
        dragging.current = false;
        return;
      }
      // Only now: capturing earlier would steal vertical scrolls.
      event.currentTarget.setPointerCapture(event.pointerId);
      dragged.current = true;
    }

    const dx = event.clientX - last.current.x;
    const dt = event.timeStamp - last.current.time;
    offset.set(offset.get() + dx);
    if (dt > 0) {
      const sample = (dx / dt) * 1000;
      // Smoothed, so one stuttery frame at the end doesn't define the throw.
      velocity.current = velocity.current * 0.7 + sample * 0.3;
    }
    last.current = { x: event.clientX, time: event.timeStamp };
  };

  /**
   * Whether the pointer is still over the marquee once a gesture ends.
   *
   * Re-derived from the release coordinates rather than trusted from
   * enter/leave: pointer capture suppresses boundary events for the duration of
   * a drag, so `hovering` can be stale by the time we get here. A touch pointer
   * is never "over" anything after it lifts.
   */
  const stillHovering = (event: React.PointerEvent<HTMLDivElement>): boolean => {
    if (event.pointerType !== "mouse") return false;
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return false;
    return (
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom
    );
  };

  /** Drops every scrap of gesture state. Stale state here is what kept the
   *  marquee paused after a click, so this runs on every way a gesture can
   *  end — up, cancel, and losing the capture to something else. */
  const clearGesture = (event: React.PointerEvent<HTMLDivElement>) => {
    dragging.current = false;
    axis.current = "pending";
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    // Read both before clearing — `clearGesture` resets the axis, and the throw
    // below depends on what the gesture turned out to be.
    const wasDragging = dragging.current;
    const wasHorizontal = axis.current === "horizontal";
    clearGesture(event);
    hovering.current = stillHovering(event);
    if (!wasDragging) return;

    // A throw that ended in a pause is not a throw. Neither is a tap.
    const stale = event.timeStamp - last.current.time > 120;
    velocity.current =
      wasHorizontal && !stale
        ? Math.max(-MAX_THROW_SPEED, Math.min(MAX_THROW_SPEED, velocity.current))
        : 0;

    // With momentum still to run, the frame loop applies the wait once it
    // settles. Without it, the wait starts now — and a pointer still over the
    // marquee holds the drift anyway, until it leaves.
    dragDelayOwed.current = true;
    if (velocity.current === 0) {
      dragDelayOwed.current = false;
      scheduleResume(hovering.current ? 0 : DRAG_RESUME_DELAY_MS);
    }
  };

  const onPointerCancel = (event: React.PointerEvent<HTMLDivElement>) => {
    clearGesture(event);
    velocity.current = 0;
    dragDelayOwed.current = false;
    hovering.current = stillHovering(event);
    scheduleResume(hovering.current ? 0 : DRAG_RESUME_DELAY_MS);
  };

  // Capture can be taken away (a browser gesture, a dev-tools interruption)
  // without pointerup ever arriving. Without this the drag state would stick
  // and the marquee would never move again.
  const onLostPointerCapture = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    axis.current = "pending";
    hovering.current = stillHovering(event);
    dragDelayOwed.current = true;
    if (velocity.current === 0) {
      dragDelayOwed.current = false;
      scheduleResume(hovering.current ? 0 : DRAG_RESUME_DELAY_MS);
    }
  };

  // A drag that finishes over a card would otherwise open that service.
  const onClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!dragged.current) return;
    event.preventDefault();
    event.stopPropagation();
    dragged.current = false;
  };

  /* --------------------------------------------------------------- focus */

  // Tabbing to a card that is off-screen would leave the focus ring invisible:
  // the viewport is `overflow: hidden`, so the browser cannot scroll it into
  // view itself (WCAG 2.4.11).
  //
  // Solved in *folded* coordinates, not by nudging the running offset. A
  // relative nudge looks right until it pushes the offset across a fold, at
  // which point the track jumps a whole set and takes the focused card back
  // out of view — the visible symptom being a focus ring you cannot find. Here
  // the target offset is computed from the card's fixed position in the track
  // and written straight to `offset`: values in `(-setWidth, 0]` pass through
  // `wrapOffset` unchanged, so what is set is what is rendered.
  const revealFocused = (target: HTMLElement) => {
    const viewport = viewportRef.current;
    const card = target.closest("a");
    const width = setWidth.current;
    if (!viewport || !card || width <= 0) return;

    const cardLeft = card.offsetLeft;
    const cardWidth = card.offsetWidth;
    const viewWidth = viewport.clientWidth;
    const current = wrapOffset(offset.get(), width);
    const screenLeft = cardLeft + current;

    let target_ = current;
    if (screenLeft < FOCUS_PADDING) {
      target_ = FOCUS_PADDING - cardLeft;
    } else if (screenLeft + cardWidth > viewWidth - FOCUS_PADDING) {
      target_ = viewWidth - FOCUS_PADDING - cardWidth - cardLeft;
    } else {
      return; // already comfortably in view
    }

    // Keep it inside the fold window so it renders exactly as written. The
    // first card wants a positive offset for its padding; 0 is close enough
    // and still shows it whole.
    offset.set(Math.min(0, Math.max(-width + 1, target_)));
  };

  /**
   * Keyboard focus, as distinct from the focus a mouse click leaves behind.
   *
   * `:focus-visible` is exactly this distinction, and the browser already
   * computes it — a link focused by clicking does not match, one reached by Tab
   * does. Treating every focus as a pause was the bug: clicking a card left it
   * focused, the marquee read that as keyboard focus, and it stayed paused
   * until something else was clicked.
   */
  const isKeyboardFocus = (element: Element): boolean => {
    try {
      return element.matches(":focus-visible");
    } catch {
      // Pre-:focus-visible engine: better to drift than to stick.
      return false;
    }
  };

  const onFocusCapture = (event: React.FocusEvent<HTMLDivElement>) => {
    if (!isKeyboardFocus(event.target)) return;
    keyboardFocus.current = true;
    velocity.current = 0;
    if (!reduce) revealFocused(event.target);
  };

  const onBlurCapture = (event: React.FocusEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    if (!keyboardFocus.current) return;
    keyboardFocus.current = false;
    scheduleResume();
  };

  /* ------------------------------------------- reduced motion: drag only */

  const scrollerRef = useRef<HTMLDivElement>(null);
  const scrollDrag = useRef<{ x: number; left: number } | null>(null);

  const onScrollerPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    if (!el || event.pointerType === "touch") return; // touch already scrolls
    scrollDrag.current = { x: event.clientX, left: el.scrollLeft };
    dragged.current = false;
  };

  const onScrollerPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = scrollerRef.current;
    const from = scrollDrag.current;
    if (!el || !from) return;
    const dx = event.clientX - from.x;
    if (!dragged.current && Math.abs(dx) < DRAG_THRESHOLD) return;
    if (!dragged.current) {
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    el.scrollLeft = from.left - dx;
  };

  const onScrollerPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    scrollDrag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  /* --------------------------------------------------------------- cards */

  const renderCard = (card: Card, duplicate = false) => {
    const { Icon } = card;
    return (
      <a
        key={`${card.key}${duplicate ? "-dup" : ""}`}
        href={`/${locale}/services/${card.slug}`}
        // The second set exists only for the seamless loop — keep it out of the
        // a11y tree and the tab order so each service is announced once.
        aria-hidden={duplicate || undefined}
        tabIndex={duplicate ? -1 : undefined}
        // Without this the browser's native image/link drag starts instead of
        // ours the moment a mouse drag begins on a card.
        draggable={false}
        className="flex w-50 max-w-full shrink-0 flex-col text-center justify-center gap-4 rounded-card border border-line bg-cream p-7 transition-colors duration-500 hover:bg-ivory focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
      >
        <Icon className="h-7 w-7 text-clay self-center" strokeWidth={1.25} aria-hidden />
        <h3 className="text-[13px] font-semibold uppercase tracking-[0.15em] text-brown">
          {card.title}
        </h3>
      </a>
    );
  };

  return (
    <Section id="servicios" aria-labelledby="servicios-kicker" className="bg-bone border-line border-b">
      <div className="flex items-start justify-between gap-6">
        <Kicker id="servicios-kicker">{t("kicker")}</Kicker>

        {/* WCAG 2.2.2: the drift starts on its own and runs well past five
            seconds, so it needs a control that stops it. Hidden under Reduced
            Motion, where nothing moves by itself for it to stop. */}
        {!reduce && (
          <button
            type="button"
            onClick={() => {
              setPaused((value) => !value);
              velocity.current = 0;
            }}
            aria-pressed={paused}
            aria-label={paused ? t("marquee.play") : t("marquee.pause")}
            className="-mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-full text-clay transition-colors duration-500 hover:bg-cream hover:text-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 focus-visible:ring-offset-bone"
          >
            {paused ? (
              <Play className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
            ) : (
              <Pause className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
            )}
          </button>
        )}
      </div>

      {reduce ? (
        // Reduced motion → an ordinary scrollable strip. Nothing animates; the
        // browser handles touch scrolling and keyboard focus, and the pointer
        // handlers add mouse drag on top.
        <div
          ref={scrollerRef}
          onPointerDown={onScrollerPointerDown}
          onPointerMove={onScrollerPointerMove}
          onPointerUp={onScrollerPointerUp}
          onPointerCancel={onScrollerPointerUp}
          onClickCapture={onClickCapture}
          className="services-marquee mt-12 w-full overflow-x-auto overscroll-x-contain"
        >
          <div className="flex w-max gap-6 pb-2">
            {cards.map((card) => renderCard(card))}
          </div>
        </div>
      ) : (
        <div
          ref={viewportRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={onPointerCancel}
          onLostPointerCapture={onLostPointerCapture}
          onClickCapture={onClickCapture}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") hovering.current = true;
          }}
          onPointerLeave={() => {
            if (dragging.current) {
              hovering.current = false;
              return;
            }
            // Only a leave that ends an actual hover resumes the drift. A drag
            // released outside the marquee also produces a `pointerleave` —
            // releasing the capture re-evaluates the boundary, so it arrives
            // just *after* the `pointerup` that scheduled the post-drag wait,
            // and treating it as a hover-leave cancelled that wait and started
            // the drift immediately. By then `endDrag` has already set
            // `hovering` false, which is what makes this guard catch it.
            if (!hovering.current) return;

            // A genuine hover-leave: nothing left to wait for, including any
            // countdown a drag that ended *on* the marquee had queued up.
            hovering.current = false;
            dragDelayOwed.current = false;
            scheduleResume();
          }}
          onFocusCapture={onFocusCapture}
          onBlurCapture={onBlurCapture}
          // pan-y: a mostly vertical gesture still scrolls the page, a
          // horizontal one reaches us as pointer events instead of panning.
          className="services-marquee mt-12 w-full cursor-grab touch-pan-y overflow-hidden active:cursor-grabbing"
        >
          <motion.div ref={trackRef} style={{ x }} className="flex w-max will-change-transform">
            {cards.map((card) => renderCard(card))}
            {cards.map((card) => renderCard(card, true))}
          </motion.div>
        </div>
      )}

      <div className="mt-12">
        <CTALink href={`/${locale}/services`}>{t("viewAll")}</CTALink>
      </div>
    </Section>
  );
}
