/**
 * How the image-credit records are arranged on the public credits page.
 *
 * Kept out of the component because it is the one part with real rules: a
 * photograph may be used in several barrios and on the overview page, and each
 * attribution must be *findable* from every page that shows the image without
 * being *printed* more than once. The functions below are generic over the
 * credit shape so they can be exercised with plain objects.
 */

/**
 * The HTML anchor for one credit entry on the credits page.
 *
 * Scoped, because a photograph shared by two barrios is listed under both and
 * two elements may not carry the same `id`. `scope` is the barrio slug, or
 * "overview" for a photograph used only on the Barrios overview page.
 *
 * Lives here rather than in the credits page because the barrio pages link
 * *into* these anchors — two components deriving the same string independently
 * is the kind of coupling that breaks silently the first time it changes.
 */
export const creditAnchor = (creditId: string, scope: string) =>
  `credit-${scope}-${creditId}`;

type BarrioRef = {
  name: string;
  slug: string;
  /** Studio display order; `null` sorts last. */
  order: number | null;
};

type CreditLike = {
  neighbourhoods?: readonly BarrioRef[] | null;
  onOverview?: boolean | null;
};

export type CreditGroup<C> = {
  barrio: BarrioRef;
  credits: C[];
};

/**
 * Credits grouped under each barrio that names them, in the barrios' own
 * Studio order. A photograph shared by two barrios appears in both groups —
 * one record, two places to find it.
 */
export function groupCreditsByBarrio<C extends CreditLike>(
  credits: readonly C[],
): CreditGroup<C>[] {
  const groups = new Map<string, CreditGroup<C>>();

  for (const credit of credits) {
    for (const barrio of credit.neighbourhoods ?? []) {
      if (!barrio?.slug) continue;
      const group = groups.get(barrio.slug);
      if (group) group.credits.push(credit);
      else groups.set(barrio.slug, { barrio, credits: [credit] });
    }
  }

  return [...groups.values()].sort(
    (a, b) =>
      (a.barrio.order ?? Number.MAX_SAFE_INTEGER) -
        (b.barrio.order ?? Number.MAX_SAFE_INTEGER) ||
      a.barrio.name.localeCompare(b.barrio.name),
  );
}

/**
 * The overview-page section, split by how each credit is presented there.
 *
 * `only` are photographs that appear on the Barrios overview page and nowhere
 * else, so the overview section carries their full attribution. `shared` are
 * already credited under a barrio, so the overview section links across to
 * them instead of repeating the entry.
 *
 * `all` is what decides whether the section — and therefore the `#overview`
 * anchor — exists at all. It is non-empty for exactly the same records that
 * make the overview page show its credits link, which is what keeps the link
 * and its target in step.
 */
export function splitOverviewCredits<C extends CreditLike>(
  credits: readonly C[],
): { all: C[]; only: C[]; shared: C[] } {
  const all = credits.filter((credit) => credit.onOverview);
  return {
    all,
    only: all.filter((credit) => !credit.neighbourhoods?.length),
    shared: all.filter((credit) => credit.neighbourhoods?.length),
  };
}
