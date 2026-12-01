// Reads and writes plain PCM WAV files, so the voice can be timed and joined without another program.
import { readFileSync, writeFileSync } from 'node:fs';

/** The format and samples of a PCM WAV file. */
export function readWav(file) {
  const data = readFileSync(file);
  if (data.toString('ascii', 0, 4) !== 'RIFF' || data.toString('ascii', 8, 12) !== 'WAVE') throw new Error(`${file} isn't a WAV file.`);
  let offset = 12;
  let format = null;
  while (offset + 8 <= data.length) {
    const id = data.toString('ascii', offset, offset + 4);
    const size = data.readUInt32LE(offset + 4);
    const body = offset + 8;
    if (id === 'fmt ') {
      format = { audioFormat: data.readUInt16LE(body), channels: data.readUInt16LE(body + 2), sampleRate: data.readUInt32LE(body + 4), bitsPerSample: data.readUInt16LE(body + 14) };
    } else if (id === 'data') {
      if (!format) throw new Error(`${file} has no format chunk.`);
      // Some writers leave the size at 0 or past the end while streaming.
      const end = size === 0 || body + size > data.length ? data.length : body + size;
      const pcm = data.subarray(body, end);
      const bytesPerSecond = format.sampleRate * format.channels * (format.bitsPerSample / 8);
      return { ...format, pcm, duration: pcm.length / bytesPerSecond };
    }
    offset = body + size + (size % 2);
  }
  throw new Error(`${file} has no audio data.`);
}

export function wavDuration(file) {
  return readWav(file).duration;
}

/** Joins WAVs of one format, with silence after each (seconds), into one file. Returns each part's start. */
export function joinWavs(parts, out) {
  if (parts.length === 0) throw new Error('Nothing to join.');
  const first = readWav(parts[0].file);
  const { sampleRate, channels, bitsPerSample } = first;
  const frame = channels * (bitsPerSample / 8);
  const chunks = [];
  const starts = [];
  let bytes = 0;
  for (const part of parts) {
    const wav = part.file === parts[0].file ? first : readWav(part.file);
    if (wav.sampleRate !== sampleRate || wav.channels !== channels || wav.bitsPerSample !== bitsPerSample) {
      throw new Error(`${part.file} has a different format; convert it first.`);
    }
    starts.push(bytes / (sampleRate * frame));
    chunks.push(wav.pcm);
    bytes += wav.pcm.length;
    const silence = Math.round((part.pauseAfter ?? 0) * sampleRate) * frame;
    if (silence > 0) {
      chunks.push(Buffer.alloc(silence));
      bytes += silence;
    }
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + bytes, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * frame, 28);
  header.writeUInt16LE(frame, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(bytes, 40);
  writeFileSync(out, Buffer.concat([header, ...chunks]));
  return { starts, duration: bytes / (sampleRate * frame) };
}
