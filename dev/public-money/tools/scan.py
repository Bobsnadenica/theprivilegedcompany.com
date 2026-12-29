from pathlib import Path
"""Run from the private refresh cache with bul.traineddata. Layout-specific OCR, not publication."""
import numpy as np
from PIL import Image
from multiprocessing import Pool
import pymupdf as f,tesserocr as tess,re,sys

def process(n):
 path='r726'+'abcd'[(n-1)//100]
 p=f.open(path,filetype='pdf')[(n-1)%100]
 pix=p.get_pixmap(matrix=f.Matrix(3.55,3.55).prerotate(-90),colorspace=f.csGRAY)
 im=Image.frombytes("L",(pix.width,pix.height),pix.samples)
 a=np.array(im)
 mask=(a[:,100:1070]<190).sum(axis=1)>470
 edges=[0]+[int(x) for x in np.nonzero(mask[1:] & ~mask[:-1])[0]]+[im.height]
 with tess.PyTessBaseAPI(path='.',lang='bul',psm=tess.PSM.SINGLE_BLOCK) as api:
  api.SetImage(im.crop((136,0,502,im.height)))
  tsv=api.GetTSVText(0)
  found=set()
  for row in tsv.splitlines():
   ss=row.split('\t')
   if len(ss)<12 or not re.search('люл|люпин|люлин|юлин|люли|люпи|люин|люлн|людин|пюлин|лиюлин',ss[-1],re.I):continue
   y=int(ss[7])+int(ss[9])/2
   top=max(x for x in edges if x<y)
   bottom=min(x for x in edges if x>=y)
   if top in found:continue
   found.add(top)
   if bottom-top<17:continue
   crop=im.crop((45,top,1110,bottom+3))
   crop=crop.resize((586,int(crop.height*.55)))
   crop.save('crop/%03d-%04d.png'%(n,top))
if __name__=='__main__':
 assert not Path.cwd().is_relative_to(Path(__file__).resolve().parents[3])
 Path('crop').mkdir(exist_ok=True)
 with Pool(4) as pool:list(pool.imap(process,range(73,302) if not sys.argv[1:] else map(int,sys.argv[1:])))
