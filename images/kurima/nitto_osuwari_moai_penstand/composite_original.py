from PIL import Image, ImageDraw, ImageFilter, ImageOps
from pathlib import Path
import json

root=Path(__file__).parent
src=ImageOps.exif_transpose(Image.open(root/'raw/nitto_osuwari_moai_penstand_RAW_20261206_151818_005.jpg')).convert('RGB')
out=root/'original_texture_scenes_20261206'
out.mkdir(exist_ok=True)
mask=Image.new('L',src.size)
d=ImageDraw.Draw(mask)
# Original product, including its existing display tile. No product resampling.
body=[(454,612),(706,611),(713,619),(715,672),(726,675),(732,687),(736,728),(736,801),(732,829),(720,841),(713,877),(705,901),(725,917),(745,942),(761,975),(770,1013),(772,1055),(767,1090),(754,1124),(728,1143),(719,1170),(777,1159),(926,1346),(934,1359),(932,1372),(391,1410),(383,1401),(380,1190),(447,1174),(437,1160),(430,1167),(414,1167),(408,1140),(392,1128),(383,1095),(378,1053),(379,1009),(389,974),(408,944),(438,919),(451,906),(446,873),(442,844),(429,837),(425,818),(425,711),(429,685),(438,677),(442,677),(447,637)]
d.polygon(body,fill=255)
pens=[[(493,611),(499,414),(500,401),(507,393),(519,390),(534,395),(545,406),(547,611)],[(545,611),(545,479),(549,466),(560,459),(575,461),(585,469),(588,611)],[(592,611),(595,509),(601,491),(614,484),(628,481),(644,485),(647,502),(675,502),(678,517),(674,611)],[(659,612),(671,523),(681,514),(695,516),(701,521),(713,516),(722,521),(703,612)],[(505,612),(505,555),(515,547),(517,481),(526,478),(536,481),(538,548),(545,553),(548,612)]]
for p in pens:d.polygon(p,fill=255)
mask.save(out/'original_005_mask.png')
cut=src.copy().convert('RGBA');cut.putalpha(mask);cut.save(out/'original_005_cutout.png')
paths=json.loads((out/'backgrounds.json').read_text())
for name,path in paths.items():
 bg=Image.open(path).convert('RGB').resize((1080,1350),Image.Resampling.LANCZOS)
 shadow=Image.new('RGBA',bg.size);sd=ImageDraw.Draw(shadow);sd.ellipse((375,1150,961,1243),fill=(0,0,0,65));shadow=shadow.filter(ImageFilter.GaussianBlur(16))
 bg=Image.alpha_composite(bg.convert('RGBA'),shadow)
 bg.paste(src,(0,-180),mask)
 bg.convert('RGB').save(out/(name+'.png'))
 # Verify every opaque product pixel is the original RGB value.
 a=bg.convert('RGB').crop((0,0,1080,1350));original=src.crop((0,180,1080,1530));m=mask.crop((0,180,1080,1530))
 assert all(x==y for x,y,z in zip(a.getdata(),original.getdata(),m.getdata()) if z==255)
 print(name, 'verified original pixels unchanged')
