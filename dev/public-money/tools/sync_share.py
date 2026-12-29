"""Keep a crawler-friendly, directly usable version outside /dev/."""
from pathlib import Path
import sys
base=Path(__file__).resolve().parents[1]
html=(base/'index.html').read_bytes()
share=base.parents[1]/'share'/'public-money'
if '--check' in sys.argv:
    assert html==(share/'index.html').read_bytes()
    assert b'/share/public-money/cover.jpg' in html
    assert (base.parents[1]/'robots.txt').read_text().count('Allow: /dev/public-money/')==2
    image=(share/'cover.jpg').read_bytes()
    assert image[:2]==b'\xff\xd8' and len(image)<1000000
    assert any(frame in image for frame in (b'\xff\xc0\x00\x11\x08\x02v\x04\xb0',b'\xff\xc2\x00\x11\x08\x02v\x04\xb0'))
else:
    share.mkdir(parents=True,exist_ok=True)
    (share/'index.html').write_bytes(html)
