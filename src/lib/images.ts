/** A copy about 600px wide, for cards and thumbnails, where the picture's host has one. */
export function smallImage(url: string): string {
  return url
    .replace(/media\.rawg\.io\/media\/(?:resize\/\d+\/-\/)?/, "media.rawg.io/media/resize/640/-/")
    .replace(/(steamstatic\.com\/.+)\.1920x1080\.jpg$/, "$1.600x338.jpg");
}

/** RAWG's 1280px-wide copy. Other pictures stay as they are. */
export function largeImage(url: string): string {
  return url.replace(/media\.rawg\.io\/media\/(?:resize\/\d+\/-\/)?/, "media.rawg.io/media/resize/1280/-/");
}
