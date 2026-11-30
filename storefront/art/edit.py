"""Assemble a 1080p gameplay trailer from native capture, captions and game audio."""
import argparse
from pathlib import Path
import json
import subprocess
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument('capture', type=Path)
parser.add_argument('capsules', type=Path)
parser.add_argument('out', type=Path)
args = parser.parse_args()
capture = args.capture.resolve()
target = args.out.resolve()
target.mkdir(parents=True, exist_ok=True)
record = json.loads((capture / 'capture.json').read_text())
clips = record['clips']
if len(clips) < 8 or record['errors']:
    raise SystemExit('Complete a successful native capture first.')


def time(seconds):
    milliseconds = round(seconds * 1000)
    hours, rest = divmod(milliseconds, 3600000)
    minutes, rest = divmod(rest, 60000)
    whole, ms = divmod(rest, 1000)
    return f'{hours:02}:{minutes:02}:{whole:02},{ms:03}'


def run(*args):
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y',*map(str,args)], check=True)


with tempfile.TemporaryDirectory() as work:
    temp = Path(work)
    # Cut the initial menus and long stretches where the camera returns to a static state.
    ranges = [(0.05, 9.6), (clips[2]['seconds'] - .25, clips[-1]['seconds'])]
    effective_marks = []
    offset = 0
    for start, end in ranges:
        for step in clips[:-1]:
            if start <= step['seconds'] < end:
                effective_marks.append((offset+step['seconds']-start, step['caption']))
        offset += end-start
    subs = []
    for i, (begin, label) in enumerate(effective_marks):
        end = effective_marks[i+1][0] if i+1 < len(effective_marks) else offset
        subs.append(f'{i+1}\n{time(begin+.08)} --> {time(end-.04)}\n{label}\n')
    captions = target / 'SignalBreak.en.srt'
    captions.write_text('\n'.join(subs), encoding='utf-8')
    filters = []
    inputs = ''
    for i, (start,end) in enumerate(ranges):
        filters.append(f'[0:v]trim={start}:{end},setpts=PTS-STARTPTS[v{i}]')
        filters.append(f'[1:a]atrim={start}:{end},asetpts=PTS-STARTPTS[a{i}]')
        inputs += f'[v{i}][a{i}]'
    filters.append(inputs+f'concat=n={len(ranges)}:v=1:a=1[game][music]')
    overlays = []
    for i, (begin, label) in enumerate(effective_marks):
        end = effective_marks[i+1][0] if i+1 < len(effective_marks) else offset
        label_file = temp / f'label-{i}.txt'
        label_file.write_text(label, encoding='utf-8')
        overlays.append(f"drawtext=font='DejaVu Sans':textfile='{label_file}':"
                        "fontsize=43:fontcolor=0xffe6ba:box=1:boxcolor=0x15101b@0.84:"
                        f"boxborderw=13:x=(w-tw)/2:y=54:enable='between(t,{begin+.08:.3f},{end-.04:.3f})'")
    filters.append('[game]'+','.join(overlays)+'[captions]')
    filters.append('[2:v]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,format=yuv420p,trim=duration=3,fade=t=out:st=2.65:d=0.35[logo]')
    filters.append('[captions][logo]concat=n=2:v=1:a=0[v]')
    filters.append(f'[music]afade=d=0.25,afade=t=out:st={offset-.55}:d=0.5,apad=pad_dur=3,loudnorm=I=-16:LRA=8:TP=-2[a]')
    run('-i',capture/'gameplay-source.mp4','-itsoffset','0.10','-i',capture/'gameplay-mix.webm',
        '-loop',1,'-framerate',30,'-i',args.capsules.resolve()/'steam-main.jpg',
        '-filter_complex_threads',2,'-filter_complex',';'.join(filters),
        '-map','[v]','-map','[a]','-c:v','libx264','-preset','fast','-crf',18,'-threads',4,
        '-c:a','aac','-b:a','192k','-ar','48000','-ac',2,'-pix_fmt','yuv420p','-r',30,
        '-movflags','+faststart','-shortest',target/'SignalBreak-gameplay-trailer.mp4')
