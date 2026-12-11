// Screenshots of web pages as a video's pictures: their asset id, the site they credit, and the storyboard scenes they
// fill. Pure (no files), so the tests can check it; scripts/add-screenshot.mjs does the reading and writing.

export const IMAGE = /\.(png|jpe?g|webp)$/i;

/** An http(s) address, cleaned, or null. */
export function pageUrl(text) {
  const value = String(text ?? '').trim();
  if (!/^https?:\/\//i.test(value)) return null;
  try {
    return new URL(value).href;
  } catch {
    return null;
  }
}

/** The site a screenshot credits: the host without `www.`. */
export function siteOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

/** Two addresses of the same page: same host (any case, with or without www), path and query; the #part and a final / don't count. */
export function samePage(a, b) {
  const key = (text) => {
    try {
      const url = new URL(String(text ?? '').trim());
      const path = url.pathname.replace(/\/+$/, '') || '/';
      return `${url.hostname.toLowerCase().replace(/^www\./, '')}${path}${url.search}`;
    } catch {
      return null;
    }
  };
  const left = key(a);
  return left !== null && left === key(b);
}

/** The asset row's id for a screenshot file of a video: `shot-<slug>-<file name>`, in the ids' own letters. */
export function shotId(slug, file) {
  const name = String(file).split(/[\\/]/).pop().replace(IMAGE, '');
  const clean = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'shot';
  return `shot-${slug}-${clean}`;
}

/** Whether a relative path is a picture in the video's own media folder. */
export function inVideoMedia(slug, path) {
  const parts = String(path).split('/');
  return parts.length === 4 && parts[0] === 'videos' && parts[1] === slug && parts[2] === 'media' && IMAGE.test(parts[3]);
}

/**
 * Puts a screenshot into the storyboard's screenshot scenes of the same page that have no picture yet (or whose picture
 * is gone: `exists` says which files are there). Changes the storyboard in place; returns the ids of the scenes filled.
 */
export function fillScenes(storyboard, shot, exists = () => true) {
  const filled = [];
  for (const scene of storyboard?.scenes ?? []) {
    const visual = scene?.visual;
    if (!visual || visual.kind !== 'screenshot' || !samePage(visual.url, shot.url)) continue;
    if (visual.asset && visual.asset !== shot.path && exists(visual.asset)) continue;
    visual.asset = shot.path;
    visual.credit = shot.credit;
    visual.creditUrl = shot.url;
    filled.push(scene.id);
  }
  return filled;
}

/** The assets row for a screenshot: kind screenshot, source web, the page's address as its credit link, and when it was taken. */
export function shotRow({ slug, path, url, title, capturedAt, width, height }) {
  const site = siteOf(url);
  return {
    kind: 'screenshot',
    title: title || site,
    source: 'web',
    license: 'Screenshot of a web page',
    credit: site,
    creditUrl: url,
    path,
    preview: path,
    width: width ?? null,
    height: height ?? null,
    video: slug,
    capturedAt,
  };
}
