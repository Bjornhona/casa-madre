import assert from "node:assert/strict";
import test, { describe } from "node:test";

import { focalObjectPosition } from "./image-focus.ts";

/**
 * The rule with visible consequences is the last one: no hotspot must come
 * back `undefined`, not `"50% 50%"`. The components spread the result into a
 * style object, so `undefined` leaves the property unset and the image keeps
 * the centred behaviour it has today — which is what every image in the
 * dataset without a focal point relies on.
 */
describe("focalObjectPosition", () => {
  test("turns a hotspot into percentages", () => {
    assert.equal(
      focalObjectPosition({ hotspot: { x: 0.85, y: 0.2 } }),
      "85% 20%",
    );
  });

  test("keeps one decimal, without a trailing zero", () => {
    assert.equal(
      focalObjectPosition({ hotspot: { x: 0.286362917411942, y: 0.5048 } }),
      "28.6% 50.5%",
    );
    assert.equal(focalObjectPosition({ hotspot: { x: 0.123, y: 0.4 } }), "12.3% 40%");
  });

  test("re-bases the hotspot onto the cropped image", () => {
    // The crop keeps the left half; a hotspot at 40% of the original is at 80%
    // of what actually gets delivered.
    assert.equal(
      focalObjectPosition({
        hotspot: { x: 0.4, y: 0.5 },
        crop: { top: 0, bottom: 0, left: 0, right: 0.5 },
      }),
      "80% 50%",
    );
    // And with the top quarter trimmed, a hotspot at 50% sits at 33.3%.
    assert.equal(
      focalObjectPosition({
        hotspot: { x: 0.5, y: 0.5 },
        crop: { top: 0.25, bottom: 0, left: 0, right: 0 },
      }),
      "50% 33.3%",
    );
  });

  test("an all-zero crop is the same as no crop", () => {
    // What the Studio actually stores once the crop tool has been opened.
    assert.equal(
      focalObjectPosition({
        hotspot: { x: 0.3, y: 0.7 },
        crop: { top: 0, bottom: 0, left: 0, right: 0 },
      }),
      "30% 70%",
    );
  });

  test("clamps a hotspot that falls outside its own crop", () => {
    assert.equal(
      focalObjectPosition({
        hotspot: { x: 0.1, y: 0.5 },
        crop: { top: 0, bottom: 0, left: 0.5, right: 0 },
      }),
      "0% 50%",
    );
  });

  test("no hotspot leaves object-position unset, keeping today's centring", () => {
    assert.equal(focalObjectPosition(null), undefined);
    assert.equal(focalObjectPosition(undefined), undefined);
    assert.equal(focalObjectPosition({}), undefined);
    assert.equal(focalObjectPosition({ hotspot: null }), undefined);
    // Crop but no hotspot: the URL builder applies the crop, CSS stays centred.
    assert.equal(
      focalObjectPosition({ crop: { top: 0.1, bottom: 0, left: 0, right: 0 } }),
      undefined,
    );
  });

  test("a dead-centre hotspot is treated as no choice at all", () => {
    assert.equal(focalObjectPosition({ hotspot: { x: 0.5, y: 0.5 } }), undefined);
    assert.equal(
      focalObjectPosition({
        hotspot: { x: 0.5, y: 0.5 },
        crop: { top: 0, bottom: 0, left: 0, right: 0 },
      }),
      undefined,
    );
  });

  test("but a centred hotspot inside a crop is still a choice", () => {
    // Trimming the top moves the middle of the original off the middle of the
    // image that gets delivered. Shortcutting on the raw x/y would lose it.
    assert.equal(
      focalObjectPosition({
        hotspot: { x: 0.5, y: 0.5 },
        crop: { top: 0.5, bottom: 0, left: 0, right: 0 },
      }),
      "50% 0%",
    );
  });

  test("refuses nonsense rather than emitting NaN%", () => {
    assert.equal(
      focalObjectPosition({ hotspot: { x: Number.NaN, y: 0.5 } }),
      undefined,
    );
    assert.equal(
      focalObjectPosition({
        hotspot: { x: 0.5, y: 0.2 },
        crop: { top: 0.6, bottom: 0.6, left: 0, right: 0 },
      }),
      undefined,
    );
  });
});
