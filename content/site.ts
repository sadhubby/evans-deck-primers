// Site-wide settings for the home page and default metadata.

export const site = {
  /** Site name: home page heading and default browser tab title. */
  title: "Evan's Decks' Primers",
  description: "Evan's Commander deck primers: decklists, combos, strategies and statistics.",
  /**
   * Home page banner. Leave null to build it from each deck's heroImage
   * (4 slanted, blurred slices). Or set a path under /public, e.g. "/home-hero.webp",
   * to use an image you made yourself instead.
   */
  heroImage: null as string | null,
};
