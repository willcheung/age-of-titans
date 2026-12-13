"""Contact sheets for reviewing recorded motion without storing uncompressed video."""
import os,sys,json
from pathlib import Path
from PIL import Image,ImageDraw,ImageOps
base=Path(os.environ.get("LAST_WALL_MEDIA","/private/tmp/tlw-cut"))
root=base/sys.argv[1]
names=sys.argv[2:]
portrait='phone' in sys.argv[1]
meta=sorted([json.loads(k.read_text())['clip'] for k in root.glob('*.json')],key=lambda c:c['first'])
items=[c for c in meta if not names or c['name'] in names]
if not items: raise RuntimeError('No matching takes')
size=(163,290) if portrait else (292,164)
w,h=size
canvas=Image.new("RGB",(5*w,len(items)*h),(0,0,0));d=ImageDraw.Draw(canvas)
for j,c in enumerate(items):
 for n in range(5):
  src=root/(c['name']+'-'+str(n)+'.jpg')
  if not src.exists():continue
  im=Image.open(src);canvas.paste(ImageOps.contain(im,size),(w*n,h*j))
  d.text((n*w+2,h*j+2),c['name'] if n==0 else str(n),fill='#fff3dc',stroke_width=2,stroke_fill='#161410')
canvas.save(base/'check.jpg',quality=93)
