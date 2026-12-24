// Contact sheets: many frames on one picture, so a person or an agent can look at a whole video at once.
import { ffmpeg } from './edit.mjs';

/** Puts pictures of one size on a sheet. Returns { columns, rows }. */
export async function contactSheet(files, out, { portrait = true, width = portrait ? 324 : 480 } = {}) {
  // Two even rows read better than a full one and a leftover.
  const most = portrait ? 7 : 4;
  const columns = files.length > most && files.length <= most * 2 ? Math.ceil(files.length / 2) : Math.min(files.length, most);
  const rows = Math.ceil(files.length / columns);
  const height = portrait ? Math.round((width * 16) / 9) : Math.round((width * 9) / 16);
  const gap = 8;
  const scaled = files.map((_, i) => `[${i}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:gray[s${i}]`);
  const layout = files.map((_, i) => `${(i % columns) * (width + gap)}_${Math.floor(i / columns) * (height + gap)}`).join('|');
  const join = files.length === 1 ? '[s0]null[out]' : `${files.map((_, i) => `[s${i}]`).join('')}xstack=inputs=${files.length}:layout=${layout}:fill=gray[out]`;
  await ffmpeg([...files.flatMap((f) => ['-i', f]), '-filter_complex', `${scaled.join(';')};${join}`, '-map', '[out]', '-frames:v', '1', out]);
  return { columns, rows };
}

/** A frame every `every` seconds of a video on a sheet. Returns { columns, rows, count }. */
export async function videoSheet(video, out, { seconds, portrait = true, most = 28 }) {
  const count = Math.max(1, Math.min(most, Math.ceil(seconds)));
  const columns = Math.min(count, portrait ? 7 : 4);
  const rows = Math.ceil(count / columns);
  await ffmpeg(['-i', video, '-vf', `fps=${(count / seconds).toFixed(5)},scale=${portrait ? 300 : 460}:-2,tile=${columns}x${rows}:padding=8:color=gray`, '-frames:v', '1', out]);
  return { columns, rows, count, every: seconds / count };
}
