#!/usr/bin/env python3
"""Add GetYourGuide product photos to data/photos.json.

Usage (repo root): python3 scripts/photos/add_gyg.py hashes.txt
hashes.txt holds "activityId:imagefile" pairs separated by spaces or new lines, e.g.
"63242:0624d09768144dba.jpeg". The image file name is the og:image of the product page
(https://cdn.getyourguide.com/img/tour/<file>/148.jpg); GetYourGuide answers plain curl with 403,
so read it in a browser (fetch('/-t63242/') on getyourguide.com, then the og:image meta).
Each photo is downloaded at 960x640 (size 145), saved as img/gyg/<id>.webp and listed under "gyg".
"""
import json, os, re, subprocess, sys, tempfile

out_path = 'data/photos.json'
data = json.load(open(out_path)) if os.path.exists(out_path) else {'pages': {}, 'gyg': {}}
pairs = re.findall(r'(\d+):([0-9a-f]+\.(?:jpe?g|png))', open(sys.argv[1]).read())
os.makedirs('img/gyg', exist_ok=True)
added = 0
for tid, f in pairs:
    dst = f'img/gyg/{tid}.webp'
    if tid in data['gyg'] and os.path.exists(dst):
        continue
    with tempfile.NamedTemporaryFile(suffix='.jpg') as tmp:
        r = subprocess.run(['curl', '-s', '-o', tmp.name, '-w', '%{http_code}', f'https://cdn.getyourguide.com/img/tour/{f}/145.jpg'], capture_output=True, text=True)
        if r.stdout != '200':
            print('skip', tid, r.stdout); continue
        if subprocess.run(['cwebp', '-quiet', '-q', '70', tmp.name, '-o', dst]).returncode:
            print('cwebp failed', tid); continue
        wh = subprocess.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', tmp.name], capture_output=True, text=True).stdout
        w, h = [int(x) for x in re.findall(r'pixel(?:Width|Height): (\d+)', wh)]
    data['gyg'][tid] = {'src': '/' + dst, 'w': w, 'h': h, 'file': f}
    added += 1
data['gyg'] = dict(sorted(data['gyg'].items(), key=lambda kv: int(kv[0])))
json.dump(data, open(out_path, 'w'), ensure_ascii=False, indent=1)
open(out_path, 'a').write('\n')
print('added', added, 'gyg total', len(data['gyg']))
