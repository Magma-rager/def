"""Compose the illustrated master into the platform's distinct display formats."""
from pathlib import Path
from io import BytesIO
import argparse
from PIL import Image, ImageDraw, ImageFont, ImageOps
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument("out", type=Path)
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
source = Image.open(Path(__file__).with_name('key-art.png')).convert('RGB')
face = TTFont(next((root / 'public/fonts').glob('bigshouldersdisplay-*.woff2')))
face = instantiateVariableFont(face, {'wght': 900})
face.flavor = None
font_bytes = BytesIO()
face.save(font_bytes)
family = font_bytes.getvalue()
gold = (255, 224, 161)
dark = (20, 16, 24)
sizes = {
    'steam-header': (920, 430), 'steam-small': (462, 174),
    'steam-main': (1232, 706), 'steam-vertical': (748, 896),
    'library-capsule': (600, 900), 'library-header': (920, 430),
    'library-hero': (3840, 1240), 'itch-cover': (630, 500),
    'itch-banner': (960, 320), 'library-logo': (1280, 720),
}


def wordmark(width):
    font = ImageFont.truetype(BytesIO(family), 250)
    label = 'SIGNAL//BREAK'
    box = font.getbbox(label, stroke_width=2)
    logo = Image.new('RGBA', (box[2]-box[0]+30, box[3]-box[1]+50))
    draw = ImageDraw.Draw(logo)
    x, y = 15-box[0], 10-box[1]
    draw.text((x+3, y+5), label, font=font, fill=dark, stroke_width=5, stroke_fill=dark)
    draw.text((x, y), label, font=font, fill=gold, stroke_width=2, stroke_fill=(27, 20, 21))
    mw = logo.width
    draw.line((16,logo.height-19,mw-16,logo.height-19),fill=(195,123,70),width=3)
    draw.line((int(mw*.39),logo.height-19,int(mw*.63),logo.height-19),fill=(91,201,194),width=5)
    return logo.resize((width,round(width*logo.height/mw)),Image.Resampling.LANCZOS)


def jacket(w, h, small=False):
    if small:
        crop = (296, 205, 1256, 566)
        scene = source.crop(crop).resize((w, h), Image.Resampling.LANCZOS).convert('RGBA')
    elif h > w:
        scene = ImageOps.fit(source.crop((165,103,1345,855)), (w,h),
                             method=Image.Resampling.LANCZOS, centering=(.49,.38)).convert('RGBA')
    else:
        scene = ImageOps.fit(source,(w,h),Image.Resampling.LANCZOS,centering=(.5,.42)).convert('RGBA')
    mask = Image.new('RGBA',(1,h))
    base = .42 if small else .59
    mask.putdata([(17,13,20,min(222,round(222*max(0,(y/h-base)/(1-base)))))
                  for y in range(h)])
    return Image.alpha_composite(scene, mask.resize((w,h)))


def picture(name, w, h):
    if name == 'library-logo':
        img = Image.new('RGBA',(w,h))
        logo = wordmark(1170)
        img.alpha_composite(logo,((w-logo.width)//2,(h-logo.height)//2))
        return img
    if name == 'library-hero':
        # Library title is separate. Keep all three heroes in the center safe area.
        backdrop = ImageOps.fit(source,(w,h),Image.Resampling.LANCZOS,centering=(.5,.38))
        foreground = source.crop((98,180,1450,798)).resize((2520,1153),Image.Resampling.LANCZOS)
        feather = Image.new('L',foreground.size)
        feather.putdata([min(255, max(0,round(255*min(x,foreground.width-1-x,y,foreground.height-1-y)/150)))
                         for y in range(foreground.height) for x in range(foreground.width)])
        backdrop.paste(foreground,((w-foreground.width)//2,50),feather)
        return backdrop
    small = name == 'steam-small'
    img = jacket(w,h,small)
    logo = wordmark(round(w*(.90 if small else .83 if h>w else .73)))
    y = h-logo.height-round(h*(.045 if small else .075))
    img.alpha_composite(logo,((w-logo.width)//2,y))
    return img.convert('RGB')


for name,(width,height) in sizes.items():
    extension = 'png' if name.startswith('library-') else 'jpg'
    img = picture(name,width,height)
    img.save(args.out / f'{name}.{extension}', quality=95, optimize=True)
    assert img.size == (width,height)
icon = Image.open(root / 'public/icon-512.png').convert('RGBA')
icon.thumbnail((256,256),Image.Resampling.LANCZOS)
icon.save(args.out / 'app-icon-256.png')
icon.save(args.out / 'shortcut.ico',sizes=[(16,16),(32,32),(48,48),(64,64),(128,128),(256,256)])
icon.resize((184,184),Image.Resampling.LANCZOS).convert('RGB').save(args.out / 'community-icon-184.jpg',quality=96)
