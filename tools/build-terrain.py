"""Project Yamanashi airborne LiDAR DEM/DSM1 + ortho to the Kofu map.

Source: 山梨県「山梨県点群データ（航空LP・MMS）」CC BY 4.0
https://www.geospatial.jp/ckan/dataset/yamanashi-pointcloud-2024
https://creativecommons.org/licenses/by/4.0/
See https://gic-yamanashi.s3.ap-northeast-1.amazonaws.com/2024/doc/license.pdf
Dependencies: numpy scipy pillow tifffile pyproj
Run in an empty directory. Six GeoTIFFs per layer are cached as ZIPs.
"""
from io import BytesIO
from pathlib import Path
from urllib.request import urlretrieve
from zipfile import ZipFile

import numpy as np
import scipy.ndimage as ndi
import tifffile
from PIL import Image
from pyproj import Transformer

BASE = 'https://japan-pointcloud.s3.ap-northeast-1.amazonaws.com/Yamanashi/2024'
SOURCES = {'gridtif': '03/LP/Grid', 'dsm1gridtif': '01/LP/Grid', 'ortho': '01/LP/Ortho'}
PROJ = Transformer.from_crs(4326, 6676, always_xy=True)


def mosaic(layer):
    rows = []
    for i in range(2, 5):
        row = []
        for j in (5, 6):
            tile = f'08LE21{i}{j}'
            cache = Path(f'{layer}-{tile}.zip')
            if not cache.exists():
                url = f'{BASE}/{SOURCES[layer]}/TIFF/08/LE/21/{tile}.zip'
                urlretrieve(url, cache.with_suffix('.tmp'))
                cache.with_suffix('.tmp').replace(cache)
            with ZipFile(cache) as z, tifffile.TiffFile(BytesIO(z.read(f'{tile}.tif'))) as tif:
                meta = tif.geotiff_metadata
                assert meta['ModelTiepoint'][3:5] == [4000+400*j, -36000-300*i]
                assert meta['ModelPixelScale'][0] == (0.25 if layer == 'ortho' else 0.5)
                row.append(tif.asarray())
        rows.append(np.concatenate(row, axis=1))
    return np.concatenate(rows)


def fill_water(dem):
    # The moat and rivers were masked by the survey. Derive a level for
    # the moat from its shoreline. Interpolate river gaps from both banks.
    missing = ~np.isfinite(dem) | (abs(dem) > 1000)
    labels, _ = ndi.label(missing)
    moat = labels == labels[1320, 800]
    assert missing[1320, 800] and moat.sum() < 20000
    shore = ndi.binary_dilation(moat) & ~missing
    level = np.median(dem[shore])
    print('Moat height estimate', level, 'm')
    dem[moat] = level
    missing[moat] = False
    dem[missing] = 0
    weight = ndi.gaussian_filter((~missing).astype('f'), 5)
    smoothed = ndi.gaussian_filter(dem, 5)
    assert np.min(weight[missing]) > 0
    dem[missing] = smoothed[missing]/weight[missing]
    # Fix original samples and relax only the missing cells.
    i, j = np.nonzero(missing)
    i0, j0 = np.maximum(i-1, 0), np.maximum(j-1, 0)
    i1, j1 = np.minimum(i+1, dem.shape[0]-1), np.minimum(j+1, dem.shape[1]-1)
    for _ in range(100):
        dem[i,j] = (dem[i0,j]+dem[i1,j]+dem[i,j0]+dem[i,j1])*0.25
    return dem


def project(data, scale, texture=False):
    # North-west to south-east. Elevations sit on mesh vertices, colours
    # at texture-pixel centres. Both original GeoTIFFs are PixelIsArea.
    h, w = 640*scale + int(not texture), 680*scale + int(not texture)
    dst = np.empty((h, w, *data.shape[2:]), dtype=data.dtype)
    shift = 0.5 if texture else 0.
    for top in range(0, h, 128):
        bottom = min(h, top+128)
        y, x = np.mgrid[top:bottom, 0:w]
        lon = 138.57105 + ((x+shift)/scale - 340)/90540
        lat = 35.66535 - ((y+shift)/scale - 320)/110950
        east, north = PROJ.transform(lon, lat)
        row = (-36600 - north)*scale - .5
        col = (east - 6000)*scale - .5
        assert (0 <= row.min() and row.max() < data.shape[0]-1 and
                0 <= col.min() and col.max() < data.shape[1]-1)
        if texture:
            for channel in range(3):
                dst[top:bottom,:,channel] = ndi.map_coordinates(
                    data[:,:,channel], (row, col), order=1)
        else:
            dst[top:bottom] = ndi.map_coordinates(data, (row, col), order=1)
    return dst


if __name__ == '__main__':
    elevation = project(fill_water(mosaic('gridtif')), 2)
    assert elevation.shape == (1281, 1361) and np.isfinite(elevation).all()
    print('Surface', elevation.min(), elevation.max(), 'm')
    elevation.astype('<f4').tofile('surface.bin')
    dsm = project(mosaic('dsm1gridtif'), 2)
    assert dsm.shape == elevation.shape and np.all((dsm > 200) & (dsm < 500))
    print('DSM1', dsm.min(), dsm.max(), 'm')
    dsm.astype('<f4').tofile('dsm.bin')
    ortho = project(mosaic('ortho'), 4, texture=True)
    assert ortho.shape == (2560, 2720, 3)
    Image.fromarray(ortho).save('ortho.webp', quality=90, method=5)
