"""Sample a far-field elevation mesh using Mapzen Terrarium DEM data, not map imagery.
Run: python3 tools/relief.py /path/to/temporary-tile-cache
Requires Pillow to decode the elevation grid.
"""
import io
import json
import math
from pathlib import Path
import sys
import urllib.request

from PIL import Image

root=Path(__file__).resolve().parents[1]
folder=Path(sys.argv[1])
folder.mkdir(exist_ok=True, parents=True)
lat,lon=json.loads((root/'district.json').read_text())['origin']
zoom=10
scale=256*(2**zoom)
cx=(.5+lon/360)*scale
cy=(1-math.asinh(math.tan(math.radians(lat)))/math.pi)*scale/2
mpp=math.cos(math.radians(lat))*2*math.pi*6378137/scale
tiles={}

def sample(i,j):
    tx,ty=i//256,j//256
    if (tx,ty) not in tiles:
        path=folder/f'{zoom}-{tx}-{ty}.png'
        if not path.exists():
            url=f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{tx}/{ty}.png'
            print(url)
            with urllib.request.urlopen(url,timeout=25) as response:
                path.write_bytes(response.read())
        raster=Image.open(io.BytesIO(path.read_bytes()))
        assert raster.size==(256,256)
        tiles[(tx,ty)]=raster
    r,g,b,*_=tiles[(tx,ty)].getpixel((i%256,j%256))
    return r*256+g+b/256-32768

def elevation(x,z):
    x=cx+x/mpp-.5
    z=cy+z/mpp-.5
    i,j=math.floor(x),math.floor(z)
    a,b=x-i,z-j
    return round((1-b)*((1-a)*sample(i,j)+a*sample(i+1,j))+
                 b*((1-a)*sample(i,j+1)+a*sample(i+1,j+1)))

# Polar grid preserves the silhouette in all directions with few vertices.
steps=640
rings=[*range(2400,21000,360),*range(21600,37000,900)]
heights=[elevation(r*math.sin(math.tau*j/steps),r*math.cos(math.tau*j/steps))
         for r in rings for j in range(steps)]
base=elevation(0,0)
print('Elevation in metres',base,min(heights),max(heights))
assert 480<base<700 and 2100<max(heights)<2400
data=dict(origin=[lat,lon],base=base,rings=rings,steps=steps,heights=heights)
(root/'relief.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
