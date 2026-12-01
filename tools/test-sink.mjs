// A fake of every outside service the studio talks to, on 127.0.0.1:9621, for tests: Pexels, Pixabay, Openverse and
// ElevenLabs answer from fixtures, and their files are small clips made with ffmpeg. Point the scripts at it with
// STUDIO_API_BASE=http://127.0.0.1:9621. No real service is ever called.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { join } from 'node:path';

const PORT = Number(process.env.SINK_PORT ?? 9621);
const BASE = `http://127.0.0.1:${PORT}`;
const FILES = join(import.meta.dirname, '..', '.dashagent-dev', 'sink-files');
mkdirSync(FILES, { recursive: true });
const make = (name, args) => {
  if (!existsSync(join(FILES, name))) spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args, join(FILES, name)]);
};
make('portrait.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=720x1280:r=30:d=6', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p']);
make('landscape.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=1280x720:r=30:d=6', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p']);
make('photo.jpg', ['-f', 'lavfi', '-i', 'testsrc2=s=1600x1067:d=1', '-frames:v', '1']);
make('preview.jpg', ['-f', 'lavfi', '-i', 'testsrc2=s=480x270:d=1', '-frames:v', '1']);
make('music.mp3', ['-f', 'lavfi', '-i', 'sine=frequency=220:duration=60', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=60', '-filter_complex', 'amix=inputs=2,volume=0.5']);
make('speech.mp3', ['-f', 'lavfi', '-i', 'sine=frequency=440:duration=2']);

const calls = [];
const json = (res, body, status = 200) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(body));
};

const pexelsVideo = (id, portrait) => ({
  id, width: portrait ? 1080 : 1920, height: portrait ? 1920 : 1080, duration: 8, url: `https://www.pexels.com/video/${id}/`, image: `${BASE}/files/preview.jpg`,
  user: { name: `Sink Creator ${id}` },
  video_files: [{ id: id * 10, quality: 'hd', file_type: 'video/mp4', width: portrait ? 1080 : 1920, height: portrait ? 1920 : 1080, link: `${BASE}/files/${portrait ? 'portrait' : 'landscape'}.mp4` }],
});

createServer((req, res) => {
  const url = new URL(req.url, BASE);
  calls.push({ method: req.method, path: url.pathname, auth: Boolean(req.headers.authorization || req.headers['xi-api-key'] || url.searchParams.get('key')) });
  if (url.pathname.startsWith('/files/')) {
    const file = join(FILES, url.pathname.slice(7));
    if (!existsSync(file)) return json(res, { error: 'not found' }, 404);
    res.writeHead(200, { 'content-type': file.endsWith('.mp4') ? 'video/mp4' : file.endsWith('.mp3') ? 'audio/mpeg' : 'image/jpeg' });
    return res.end(readFileSync(file));
  }
  if (url.pathname === '/calls') return json(res, calls);
  if (url.pathname === '/api.pexels.com/videos/search') {
    if (!req.headers.authorization) return json(res, { error: 'no key' }, 401);
    const portrait = url.searchParams.get('orientation') === 'portrait';
    return json(res, { videos: [pexelsVideo(101, portrait), pexelsVideo(102, portrait), pexelsVideo(103, portrait)] });
  }
  if (url.pathname === '/api.pexels.com/v1/search') {
    if (!req.headers.authorization) return json(res, { error: 'no key' }, 401);
    return json(res, { photos: [201, 202].map((id) => ({ id, width: 1600, height: 1067, url: `https://www.pexels.com/photo/${id}/`, photographer: `Sink Photographer ${id}`, alt: 'A test photo', src: { large2x: `${BASE}/files/photo.jpg`, medium: `${BASE}/files/preview.jpg` } })) });
  }
  if (url.pathname === '/pixabay.com/api/videos/') {
    if (!url.searchParams.get('key')) return json(res, { error: 'no key' }, 401);
    return json(res, { hits: [{ id: 301, pageURL: 'https://pixabay.com/videos/id-301/', tags: 'test', duration: 8, user: 'sink_user', videos: { large: { url: `${BASE}/files/portrait.mp4`, width: 1080, height: 1920, thumbnail: `${BASE}/files/preview.jpg` } } }] });
  }
  if (url.pathname === '/pixabay.com/api/') {
    if (!url.searchParams.get('key')) return json(res, { error: 'no key' }, 401);
    return json(res, { hits: [{ id: 401, pageURL: 'https://pixabay.com/photos/id-401/', tags: 'test', largeImageURL: `${BASE}/files/photo.jpg`, webformatURL: `${BASE}/files/preview.jpg`, imageWidth: 1600, imageHeight: 1067, user: 'sink_user' }] });
  }
  if (url.pathname === '/api.openverse.org/v1/audio/') {
    return json(res, { results: [
      { id: 'ov-nc', title: 'Not for commerce', url: `${BASE}/files/music.mp3`, creator: 'x', license: 'by-nc', duration: 60000 },
      { id: 'ov-1', title: 'Sink Morning', url: `${BASE}/files/music.mp3`, creator: 'Sink Band', license: 'by', license_version: '4.0', foreign_landing_url: 'https://example.com/track', duration: 60000, filetype: 'mp3' },
    ] });
  }
  if (url.pathname.startsWith('/api.elevenlabs.io/v1/text-to-speech/')) {
    if (!req.headers['xi-api-key']) return json(res, { detail: 'no key' }, 401);
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      const text = JSON.parse(body).text ?? '';
      const chars = [...text];
      const step = 2 / Math.max(chars.length, 1);
      json(res, {
        audio_base64: readFileSync(join(FILES, 'speech.mp3')).toString('base64'),
        alignment: { characters: chars, character_start_times_seconds: chars.map((_, i) => +(i * step).toFixed(3)), character_end_times_seconds: chars.map((_, i) => +((i + 1) * step).toFixed(3)) },
      });
    });
    return;
  }
  json(res, { error: `The sink has no ${url.pathname}` }, 404);
}).listen(PORT, '127.0.0.1', () => console.log(`sink on ${BASE}`));
