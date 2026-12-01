import { execFileSync } from 'node:child_process';

const [original, endCard, cue, output] = process.argv.slice(2);
if (!output) throw new Error('Usage: node tools/brand-trailer.mjs SOURCE.mp4 END-CARD.png CUE.s16le OUTPUT.mp4');

const seconds = Number(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
  '-show_entries', 'stream=duration', '-of', 'default=noprint_wrappers=1:nokey=1', original], { encoding: 'utf8' }).trim());
if (!Number.isFinite(seconds) || seconds < 1) throw new Error('Could not read the trailer video duration');
const cardLength = 2.35;
const combined = seconds + cardLength;
const fadeStart = (seconds - 0.22).toFixed(3);
const audioDelay = Math.round((seconds + 0.15) * 1000);
const filters = [
  `[0:v]setpts=PTS-STARTPTS,fade=t=out:st=${fadeStart}:d=0.22[game]`,
  `[1:v]format=yuv420p,trim=duration=${cardLength},setpts=PTS-STARTPTS,fade=t=in:st=0:d=0.22,fade=t=out:st=2.1:d=0.25[studio]`,
  '[game][studio]concat=n=2:v=1:a=0[v]',
  `[0:a]afade=t=out:st=${(seconds - 0.66).toFixed(3)}:d=0.66,apad,atrim=duration=${combined}[music]`,
  `[2:a]volume=2,adelay=${audioDelay}:all=1,apad,atrim=duration=${combined}[cue]`,
  '[music][cue]amix=inputs=2:duration=first:normalize=0[a]',
].join(';');

execFileSync('ffmpeg', ['-hide_banner', '-y', '-i', original, '-loop', '1', '-framerate', '30',
  '-i', endCard, '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', cue,
  '-filter_complex', filters, '-map', '[v]', '-map', '[a]', '-r', '30', '-c:v', 'libx264',
  '-crf', '18', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k',
  '-movflags', '+faststart', output], { stdio: 'inherit' });
