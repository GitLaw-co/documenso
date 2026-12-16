/** Below this width-to-height ratio a logo counts as square, as in GitLaw's own app. */
const SQUARE_LOGO_MAX_RATIO = 1.5;

/** A square logo fills a 40px tile edge to edge; a wide one sits on a padded card. */
export const isSquareLogo = (width: number, height: number): boolean =>
  height > 0 && width / height < SQUARE_LOGO_MAX_RATIO;
