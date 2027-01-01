"""Fetch the open map data for one driving area.  python fetch.py <folder> <west> <south> <east> <north>
Roads, buildings, places: Overture Maps (roads and buildings ODbL, places CDLA-Permissive 2.0). Heights: Copernicus DEM GLO-30.
Both are read straight from their public storage; no key and no account."""
import concurrent.futures as cf, os, sys, urllib.parse
import pyarrow as pa, pyarrow.compute as pc, pyarrow.fs as fs, pyarrow.parquet as pq
RELEASE = '2026-12-16.0'
OUT = sys.argv[1]; B = tuple(map(float, sys.argv[2:6])); os.makedirs(OUT, exist_ok=True)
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
        a = pf.read_row_groups(g); q = lambda n: pc.struct_field(a['bbox'], n)
        return a.filter(pc.and_(pc.and_(pc.less(q('xmin'), B[2]), pc.greater(q('xmax'), B[0])), pc.and_(pc.less(q('ymin'), B[3]), pc.greater(q('ymax'), B[1]))))
    with cf.ThreadPoolExecutor(24) as x: o = [a for a in x.map(one, files) if a is not None and a.num_rows]
    a = pa.concat_tables(o, promote_options='permissive'); pq.write_table(a, f'{OUT}/{t}.parquet'); print(t, a.num_rows)
for th, t in [('transportation', 'segment'), ('buildings', 'building'), ('base', 'infrastructure'), ('places', 'place')]: fetch(th, t)
import rasterio, numpy as np
from rasterio.windows import from_bounds
la, lo = int(-(-B[1] // 1)) if B[1] < 0 else int(B[1]), int(B[0])
name = f'Copernicus_DSM_COG_10_{"S" if B[1] < 0 else "N"}{abs(int(B[1] // 1)):02d}_00_E{lo:03d}_00_DEM'
P = 0.035
with rasterio.Env(AWS_NO_SIGN_REQUEST='YES'), rasterio.open(f'https://copernicus-dem-30m.s3.amazonaws.com/{name}/{name}.tif') as r:
    w = from_bounds(B[0] - P, B[1] - P, B[2] + P, B[3] + P, r.transform).round_offsets().round_lengths(); a = r.read(1, window=w); np.savez(f'{OUT}/dem.npz', z=a, t=np.array(r.window_transform(w))[:6]); print('dem', a.shape, a.min(), a.max())
