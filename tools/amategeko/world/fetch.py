"""Fetch the open map data for the driving maps.  python fetch.py <folder> <west> <south> <east> <north>
Everything of the app: fetch.py <folder> 29.58 -2.20 30.56 -1.47, then network.py, then fetch.py with the same numbers and net.pkl at the end: the buildings on the chosen land only.
Roads, buildings, places: Overture Maps (roads and buildings ODbL, places CDLA-Permissive 2.0). Heights: Copernicus DEM GLO-30.
Both are read straight from their public storage; no key and no account."""
import concurrent.futures as cf, os, sys, urllib.parse
import pyarrow as pa, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq
RELEASE = '2026-12-16.0'
OUT = sys.argv[1]; NET = sys.argv[6] if len(sys.argv) > 6 else None; B = tuple(map(float, sys.argv[2:6])); os.makedirs(OUT, exist_ok=True)
k = dict(anonymous=True, region='us-west-2'); u = urllib.parse.urlparse(os.environ.get('HTTPS_PROXY') or '')
if u.hostname: k['proxy_options'] = {'scheme': u.scheme or 'http', 'host': u.hostname, 'port': u.port, **({'username': u.username, 'password': u.password} if u.username else {})}
if os.environ.get('CA_BUNDLE'): k['tls_ca_file_path'] = os.environ['CA_BUNDLE']
s3 = fs.S3FileSystem(**k)
def fetch(theme, t):
    files = [f.path for f in s3.get_file_info(fs.FileSelector(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={t}/')) if f.path.endswith('.parquet')]
    def one(f):
        pf = pq.ParquetFile(s3.open_input_file(f)); md = pf.metadata; ix = {md.row_group(0).column(i).path_in_schema: i for i in range(md.num_columns)}; g = []
        for r in range(md.num_row_groups):
            st = lambda n: md.row_group(r).column(ix['bbox.' + n]).statistics
            if st('xmin').min < B[2] and st('xmax').max > B[0] and st('ymin').min < B[3] and st('ymax').max > B[1]: g.append(r)
        if not g: return None
        a = pf.read_row_groups(g, columns=KEEP.get(t)); q = lambda n: pc.struct_field(a['bbox'], n)
        if NET: a = a.filter(pa.array(onland(a['bbox'].combine_chunks())))
        return a.filter(pc.and_(pc.and_(pc.less(q('xmin'), B[2]), pc.greater(q('xmax'), B[0])), pc.and_(pc.less(q('ymin'), B[3]), pc.greater(q('ymax'), B[1]))))
    with cf.ThreadPoolExecutor(24) as x: o = [a for a in x.map(one, files) if a is not None and a.num_rows]
    a = pa.concat_tables(o, promote_options='permissive'); pq.write_table(a, f'{OUT}/{t}.parquet'); print(t, a.num_rows)
KEEP = dict(building=['geometry', 'bbox', 'names', 'num_floors', 'class']) if NET else {}
if NET:                                                      # only what stands on the land of the network
    import pickle, numpy as np, shapely
    from network import KX, KY, LON0, LAT0
    Z = pickle.load(open(NET, 'rb'))['zone'].buffer(80); shapely.prepare(Z)
    def onland(b): f = lambda n: b.field(n).to_numpy(zero_copy_only=False).astype(float); return shapely.contains_xy(Z, ((f('xmin') + f('xmax')) / 2 - LON0) * KX, -((f('ymin') + f('ymax')) / 2 - LAT0) * KY)
    fetch('buildings', 'building'); sys.exit()
for th, t in [('transportation', 'segment'), ('base', 'infrastructure'), ('places', 'place')]: fetch(th, t)
import rasterio, numpy as np
from rasterio.merge import merge
# one sheet of heights is 1 degree: a map near its edge needs the next one too. (Until 2027-01 a window over the edge was read shifted by up to 200 m of height)
P = .04; b = (B[0] - P, B[1] - P, B[2] + P, B[3] + P); up = lambda la, lo: f'Copernicus_DSM_COG_10_{"S" if la < 0 else "N"}{abs(la):02d}_00_E{lo:03d}_00_DEM'
with rasterio.Env(AWS_NO_SIGN_REQUEST='YES'):
    n = [up(la, lo) for la in range(int(b[1] // 1), int(b[3] // 1) + 1) for lo in range(int(b[0] // 1), int(b[2] // 1) + 1)]
    a, t = merge([rasterio.open(f'https://copernicus-dem-30m.s3.amazonaws.com/{k}/{k}.tif') for k in n], bounds=b); np.savez(f'{OUT}/dem.npz', z=a[0], t=np.array(t)[:6]); print('dem', a.shape, a.min(), a.max())
