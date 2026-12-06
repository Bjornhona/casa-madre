import assert from "node:assert/strict";
import test, { describe } from "node:test";

import {
  decayVelocity,
  gestureAxis,
  resumeRamp,
  scrollSpeed,
  wrapOffset,
} from "./marquee.ts";

describe("wrapOffset", () => {
  test("leaves an offset already inside the set alone", () => {
    assert.equal(wrapOffset(-120, 800), -120);
    assert.equal(wrapOffset(0, 800), -0);
  });

  test("folds a drift past one full set back to the start", () => {
    // Where the old CSS animation restarted: -100% of one set is the same
    // pixels as 0, so the fold is invisible.
    assert.equal(wrapOffset(-800, 800), -0);
    assert.equal(wrapOffset(-920, 800), -120);
    assert.equal(wrapOffset(-2410, 800), -10);
  });

  test("folds a BACKWARDS drag, which is the direction the CSS loop broke on", () => {
    // Dragging right pushes the offset positive; naive `%` keeps the sign and
    // would expose the empty space before the first card.
    assert.equal(wrapOffset(120, 800), -680);
    assert.equal(wrapOffset(800, 800), -0);
    assert.equal(wrapOffset(1650, 800), -750);
  });

  test("every wrapped value stays within one set", () => {
    for (let v = -2500; v <= 2500; v += 7) {
      const wrapped = wrapOffset(v, 800);
      assert.ok(wrapped <= 0 && wrapped > -800, `${v} → ${wrapped}`);
    }
  });

  test("survives a track that has not been measured yet", () => {
    // First paint, before the ResizeObserver has reported: no division by zero,
    // no NaN written into a transform.
    assert.equal(wrapOffset(-120, 0), 0);
    assert.equal(wrapOffset(Number.NaN, 800), 0);
  });
});

describe("scrollSpeed", () => {
  test("covers one set in exactly the loop duration", () => {
    assert.equal(scrollSpeed(2750, 55), 50);
    // The speed the CSS keyframes gave, kept whatever the cards measure.
    assert.equal(scrollSpeed(1100, 55) * 55, 1100);
  });

  test("an unmeasured track does not move", () => {
    assert.equal(scrollSpeed(0, 55), 0);
    assert.equal(scrollSpeed(2750, 0), 0);
  });
});

describe("decayVelocity", () => {
  test("loses half its speed per half-life", () => {
    assert.equal(decayVelocity(100, 0.25, 0.25), 50);
    assert.ok(Math.abs(decayVelocity(100, 0.5, 0.25) - 25) < 1e-9);
  });

  test("is framerate-independent", () => {
    // One 1/60s step vs four 1/240s steps must land in the same place, or the
    // throw travels further on a 120Hz screen.
    const once = decayVelocity(1000, 1 / 60, 0.2);
    let stepped = 1000;
    for (let i = 0; i < 4; i++) stepped = decayVelocity(stepped, 1 / 240, 0.2);
    assert.ok(Math.abs(once - stepped) < 1e-9);
  });

  test("keeps direction", () => {
    assert.ok(decayVelocity(-800, 0.1, 0.2) < 0);
  });
});

describe("resumeRamp", () => {
  test("starts at a standstill, so resuming cannot jump the position", () => {
    // The whole point: speed 0 at the moment the drift is handed back.
    assert.equal(resumeRamp(0, 600), 0);
  });

  test("reaches full speed at the end of the ease, and stays there", () => {
    assert.equal(resumeRamp(600, 600), 1);
    assert.equal(resumeRamp(5000, 600), 1);
  });

  test("rises monotonically and is eased, not linear", () => {
    let previous = -1;
    for (let ms = 0; ms <= 600; ms += 25) {
      const value = resumeRamp(ms, 600);
      assert.ok(value >= previous, `${ms}ms went backwards`);
      previous = value;
    }
    // Ease-out: half way through the time, well past half the speed.
    assert.ok(resumeRamp(300, 600) > 0.8);
  });

  test("a negative or zero duration means no ramp at all", () => {
    assert.equal(resumeRamp(0, 0), 1);
    assert.equal(resumeRamp(-10, 600), 0);
  });
});

describe("gestureAxis", () => {
  test("waits until the gesture has moved far enough to read", () => {
    assert.equal(gestureAxis(0, 0, 8), "pending");
    assert.equal(gestureAxis(5, 3, 8), "pending");
  });

  test("a mostly horizontal gesture drives the marquee", () => {
    assert.equal(gestureAxis(40, 6, 8), "horizontal");
    assert.equal(gestureAxis(-40, 6, 8), "horizontal");
  });

  test("a mostly vertical gesture is left to the page", () => {
    // The rule that keeps mobile page scrolling working.
    assert.equal(gestureAxis(6, 40, 8), "vertical");
    assert.equal(gestureAxis(6, -40, 8), "vertical");
  });

  test("a diagonal tie goes to the page, not the marquee", () => {
    assert.equal(gestureAxis(20, 20, 8), "vertical");
  });
});
