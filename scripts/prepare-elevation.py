#!/usr/bin/env python3
"""Build the modern Kiel reference patch; no network calls in the game.

Input tile hashes pin the dataset snapshot. Do not silently substitute data.
Sea is connected flattened zero-height DSM, inland lakes are named plateaus.
Neither is a palaeogeographic or bathymetric reconstruction.
"""
from pathlib import Path
import hashlib
import json
import math
import subprocess
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.geo-cache'
OUT = ROOT / 'src/generated'
TILES = {
    '009': '7dc74fba5b6de12f7656610e1775a8d740ec65887f97ae8880a1d1a3ee7a8b6b',
    '010': '5c661f5bb81aa9c31c95cc63d6cb1a42b14f95968993c5e25a288f2fb0584e81',
}
# Geographic bounds are a crop, not an alternative projection/world.
WEST, EAST, SOUTH, NORTH = 9.60, 10.77, 54.035, 54.73
STRIDE = 3  # roughly 80–93 geographic metres, 8–9 compressed game metres
DLON, DLAT = 1/2400, 1/3600
DX = 111320 * math.cos(math.radians((53.55+57.96)/2)) / 10 * DLON
DZ = 111132 / 10 * DLAT
LAKES = [
    ('wittensee', 'Wittensee', 9.75917, 54.38583, 4.5),
    ('westensee', 'Westensee', 9.95, 54.2833, 6.0),
    ('selenter', 'Selenter See', 10.44528, 54.30556, 36.0),
    ('ploen', 'Großer Plöner See', 10.41417, 54.13028, 21.5),
    ('kellersee', 'Kellersee', 10.60, 54.1667, 25.0),
]

def sha(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

def read_tile(east, digest):
    name = f'Copernicus_DSM_COG_10_N54_00_E{east}_00_DEM'
    path = CACHE / (name + '.tif')
    if not path.exists():
        tmp = path.with_suffix('.tmp')
        subprocess.run(['curl', '-fL', '--retry', '3', '--max-time', '180', '--silent', '--show-error',
                        f'https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif', '-o', str(tmp)], check=True)
        if sha(tmp) != digest:
            tmp.unlink(missing_ok=True)
            raise ValueError(f'Unexpected upstream checksum for {name}')
        tmp.replace(path)
    if sha(path) != digest:
        raise ValueError(f'Checksum mismatch: {path}; remove the invalid cached file and retry')
    with Image.open(path) as im:
        if im.size != (2400, 3600) or im.mode != 'F' or tuple(im.tag_v2[33922][3:5]) != (float(east), 55.0):
            raise ValueError(f'Unexpected GeoTIFF geometry: {name}')
        if not np.allclose(im.tag_v2[33550][:2], (DLON, DLAT), atol=1e-12, rtol=0):
            raise ValueError(f'Unexpected pixel spacing: {name}')
        return np.array(im, dtype=np.float32)

def signed(mask):
    """Positive dry, negative wet; zero contour between pixel centres."""
    dry = ndi.distance_transform_edt(~mask, sampling=(DZ, DX))
    wet = ndi.distance_transform_edt(mask, sampling=(DZ, DX))
    half = min(DX, DZ)/2
    return np.where(mask, -(wet-half), dry-half)

def quantize(a, scale, limit):
    return np.rint(np.clip(a, -limit, limit)*scale).astype('<i2')

def main():
    CACHE.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    raw = np.hstack([read_tile(e, digest) for e, digest in TILES.items()])
    x0 = round((WEST-9)/DLON); x1 = round((EAST-9)/DLON)
    y0 = round((55-NORTH)/DLAT); y1 = round((55-SOUTH)/DLAT)
    a = raw[y0:y1, x0:x1].copy(); del raw
    if not np.isfinite(a).all() or a.min() < -100 or a.max() > 300:
        raise ValueError('DSM values out of expected range')
    # Copernicus flattens open water. Limit sea to connected flat zero cells
    # touching the cropped map boundary. Negative values alone are not ocean.
    zeros = np.abs(a) < .001
    seed = np.zeros_like(zeros); seed[[0,-1],:] = zeros[[0,-1],:]; seed[:,[0,-1]] = zeros[:,[0,-1]]
    ocean = ndi.binary_propagation(seed, mask=zeros)
    if not .12 < ocean.mean() < .75:
        raise ValueError('Ocean mask failed sanity check')
    # Remove high-frequency modern canopy/building artefacts conservatively;
    # broad topography remains DSM, not a bare-earth DTM.
    elevation = ndi.gaussian_filter(a, sigma=2.2, mode='nearest')
    row = slice(1, None, STRIDE); col = slice(1, None, STRIDE)
    height = quantize(elevation[row,col], 10, 300)
    coast = quantize(signed(ocean)[row,col], 4, 3500)
    chunks = [height.tobytes(), coast.tobytes()]
    h,w = height.shape
    meta = dict(format=1, source='Copernicus WorldDEM-30 (modern DSM)',
                lon=9+(x0+1.5)*DLON, lat=55-(y0+1.5)*DLAT, dlon=DLON*STRIDE, dlat=DLAT*STRIDE,
                width=w, height=h, sourceHashes=TILES, verticalScale=.40,
                lakes=[], oceanFraction=round(float(ocean.mean()), 5))
    # Five independently identified, contiguous DSM water plateaus. Compute
    # in the native grid before downsampling so narrow connections survive.
    for id,name,lon,lat,level in LAKES:
        i=math.floor((lon-9)/DLON)-x0; j=math.floor((55-lat)/DLAT)-y0
        mask=np.abs(a-level)<.002
        if not mask[j,i]: raise ValueError(f'{name} anchor not on expected plateau')
        seed=np.zeros_like(mask);seed[j,i]=True
        lake=ndi.binary_propagation(seed,mask=mask)
        ys,xs=np.where(lake)
        if len(xs)<2000 or len(xs)>70000 or np.any(lake & ocean):
            raise ValueError(f'{name} unexpected plateau extent')
        # Bounding box on the same downsampled master grid, with 60m play-space margin.
        left=max(0,(int(xs.min())-1)//STRIDE-10);right=min(w,(int(xs.max())-1)//STRIDE+12)
        top=max(0,(int(ys.min())-1)//STRIDE-10);bottom=min(h,(int(ys.max())-1)//STRIDE+12)
        # EDT on a small subwindow; shared geographic origin and pixel centres.
        xlo=left*STRIDE+1; xhi=(right-1)*STRIDE+2
        ylo=top*STRIDE+1; yhi=(bottom-1)*STRIDE+2
        local=lake[ylo:yhi,xlo:xhi]
        field=quantize(signed(local)[::STRIDE,::STRIDE],4,3500)
        assert field.shape==(bottom-top,right-left)
        if min(left,top,w-right,h-bottom)<1: raise ValueError(f'{name} touches patch edge')
        if np.any(field[[0,-1],:]<0) or np.any(field[:,[0,-1]]<0): raise ValueError(f'{name} touches field edge')
        meta['lakes'].append(dict(id=id,name=name,lon=lon,lat=lat,level=level*.40,
                                  col=left,row=top,width=right-left,height=bottom-top,
                                  sourcePixels=len(xs),offset=sum(len(c) for c in chunks)))
        chunks.append(field.tobytes())
    binary=b''.join(chunks); meta['bytes']=len(binary)
    meta['sha256']=hashlib.sha256(binary).hexdigest()
    (OUT/'kiel-elevation.bin').write_bytes(binary)
    (OUT/'kiel-elevation.json').write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Kiel DSM: {w} x {h}, {len(binary):,} bytes; {len(meta["lakes"])} lakes; ocean {meta["oceanFraction"]:.1%}; sha256 {meta["sha256"]}')

if __name__ == '__main__': main()
