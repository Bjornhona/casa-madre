import assert from "node:assert/strict";
import test, { describe } from "node:test";

import {
  groupCreditsByBarrio,
  splitOverviewCredits,
} from "./image-credits.ts";
import {
  compatibleAdaptedLicences,
  licenceHref,
} from "./image-licences.ts";

/**
 * Unit tests for the credits-page arrangement and the licence table. Run with
 * `pnpm test:unit` — plain `node:test`, no framework: both modules are pure.
 *
 * These exist because the rules they encode are legal, not cosmetic. An entry
 * that renders nowhere is a licence breach; a ShareAlike adaptation relicensed
 * downwards is another. Both are invisible in a browser until the day someone
 * checks.
 */

const GRACIA = { name: "Gràcia", slug: "gracia", order: 1 };
const EIXAMPLE = { name: "Eixample", slug: "eixample", order: 2 };
const HORTA = { name: "Horta", slug: "horta", order: null };

describe("groupCreditsByBarrio", () => {
  test("orders groups by the barrio's own Studio order", () => {
    const groups = groupCreditsByBarrio([
      { id: "b", neighbourhoods: [EIXAMPLE] },
      { id: "a", neighbourhoods: [GRACIA] },
    ]);

    assert.deepEqual(
      groups.map((group) => group.barrio.slug),
      ["gracia", "eixample"],
    );
  });

  test("sorts a barrio with no order last, not first", () => {
    const groups = groupCreditsByBarrio([
      { id: "a", neighbourhoods: [HORTA] },
      { id: "b", neighbourhoods: [GRACIA] },
    ]);

    assert.deepEqual(
      groups.map((group) => group.barrio.slug),
      ["gracia", "horta"],
    );
  });

  test("lists one shared photograph under each barrio that uses it", () => {
    const shared = { id: "shared", neighbourhoods: [GRACIA, EIXAMPLE] };
    const groups = groupCreditsByBarrio([shared]);

    assert.equal(groups.length, 2);
    assert.deepEqual(groups[0].credits, [shared]);
    assert.deepEqual(groups[1].credits, [shared]);
  });

  test("ignores a credit that names no barrio", () => {
    assert.deepEqual(
      groupCreditsByBarrio([{ id: "a" }, { id: "b", neighbourhoods: [] }]),
      [],
    );
  });

  test("keeps the incoming order of credits within a group", () => {
    const groups = groupCreditsByBarrio([
      { id: "first", neighbourhoods: [GRACIA] },
      { id: "second", neighbourhoods: [GRACIA] },
    ]);

    assert.deepEqual(
      groups[0].credits.map((credit) => credit.id),
      ["first", "second"],
    );
  });
});

describe("splitOverviewCredits", () => {
  test("gives a full entry only to photographs used nowhere else", () => {
    const orphan = { id: "orphan", onOverview: true };
    const inBarrio = { id: "in-barrio", onOverview: true, neighbourhoods: [GRACIA] };

    const { only, shared } = splitOverviewCredits([orphan, inBarrio]);

    assert.deepEqual(only, [orphan]);
    assert.deepEqual(shared, [inBarrio]);
  });

  test("the section exists whenever any photograph is on the overview page", () => {
    // The overview page's credits link is gated on the same count, so a
    // non-empty `all` is what guarantees the "#overview" anchor it targets.
    const { all } = splitOverviewCredits([
      { id: "a", onOverview: true, neighbourhoods: [GRACIA] },
      { id: "b", neighbourhoods: [EIXAMPLE] },
    ]);

    assert.deepEqual(
      all.map((credit) => credit.id),
      ["a"],
    );
  });

  test("is empty when nothing is marked for the overview page", () => {
    const { all, only, shared } = splitOverviewCredits([
      { id: "a", neighbourhoods: [GRACIA] },
      { id: "b", onOverview: false },
    ]);

    assert.deepEqual([all, only, shared], [[], [], []]);
  });
});

describe("licenceHref", () => {
  test("links the canonical deed for a standard CC licence", () => {
    assert.equal(
      licenceHref("cc-by-sa-4.0"),
      "https://creativecommons.org/licenses/by-sa/4.0/",
    );
  });

  test("prefers a stored override", () => {
    assert.equal(
      licenceHref("cc-by-4.0", "https://example.org/terms"),
      "https://example.org/terms",
    );
  });

  test("treats a blank override as absent", () => {
    assert.equal(
      licenceHref("cc-by-4.0", "   "),
      "https://creativecommons.org/licenses/by/4.0/",
    );
  });

  test("has nothing to link for a custom or unverified licence", () => {
    assert.equal(licenceHref("custom"), null);
    assert.equal(licenceHref("unknown"), null);
    assert.equal(licenceHref("public-domain"), null);
    assert.equal(licenceHref(undefined), null);
  });
});

describe("compatibleAdaptedLicences", () => {
  test("permits the same ShareAlike licence or a later version", () => {
    assert.deepEqual(compatibleAdaptedLicences("cc-by-sa-3.0"), [
      "cc-by-sa-3.0",
      "cc-by-sa-4.0",
    ]);
  });

  test("never permits relicensing a ShareAlike original downwards", () => {
    const permitted = compatibleAdaptedLicences("cc-by-sa-4.0") ?? [];

    assert.deepEqual(permitted, ["cc-by-sa-4.0"]);
    for (const code of ["cc-by-4.0", "cc0-1.0", "cc-by-sa-2.0", "custom"]) {
      assert.ok(!permitted.includes(code as never), `${code} must be rejected`);
    }
  });

  test("imposes no condition when the original is not ShareAlike", () => {
    assert.equal(compatibleAdaptedLicences("cc-by-4.0"), null);
    assert.equal(compatibleAdaptedLicences("cc0-1.0"), null);
    assert.equal(compatibleAdaptedLicences("unknown"), null);
    assert.equal(compatibleAdaptedLicences(undefined), null);
  });
});
