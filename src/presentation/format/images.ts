/*
 * images
 * Which image of a game a thumbnail shows (domain-model.md): the cover, in portrait, or the
 * banner when there is no cover. The sheet shows both.
 */

/**
 * The images of a game or of a search result
 * @interface
 */
interface GameImages {
  coverUrl: string | null;
  bannerUrl: string | null;
}

/**
 * The image of a thumbnail: the cover, or else the banner
 * @param images The images of the game
 * @returns The URL, or null when the game has no image
 */
function thumbnailUrl(images: GameImages): string | null {
  return images.coverUrl ?? images.bannerUrl;
}

export { thumbnailUrl };
export type { GameImages };
