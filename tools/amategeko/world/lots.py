"""Car parks and petrol stations of the open map for amategeko/lots.js.
python lots.py raw.json   (needs pyarrow, shapely; reads the public storage of Overture Maps, no account), then node lots_fit.js raw.json
Car parks: Overture base/infrastructure (OpenStreetMap contributors, ODbL). Petrol stations: Overture places (CDLA-Permissive 2.0), only the place is used, never the name."""
import concurrent.futures as cf, json, os, sys, urllib.parse
import pyarrow.fs as fs, pyarrow.parquet as pq, shapely
RELEASE = '2026-12-16.0'; B = (29.2, -2.3, 30.6, -1.4)
k = dict(anonymous=True, region='us-west-2'); u = urllib.parse.urlparse(os.environ.get('HTTPS_PROXY') or '')
if u.hostname: k['proxy_options'] = {'scheme': u.scheme or 'http', 'host': u.hostname, 'port': u.port}
if os.environ.get('CA_BUNDLE'): k['tls_ca_file_path'] = os.environ['CA_BUNDLE']
s3 = fs.S3FileSystem(**k)
def scan(path):
    f = pq.ParquetFile(s3.open_input_file(path)); m = f.metadata; ix = {m.row_group(0).column(i).path_in_schema: i for i in range(m.num_columns)}; g = []
    for r in range(m.num_row_groups):
        st = lambda n: m.row_group(r).column(ix['bbox.' + n]).statistics
        if st('xmin').min <= B[2] and st('xmax').max >= B[0] and st('ymin').min <= B[3] and st('ymax').max >= B[1]: g.append(r)
    return f.read_row_groups(g, columns=[c for c in ('bbox', 'class', 'basic_category', 'confidence', 'geometry') if c in f.schema_arrow.names]).to_pylist() if g else []
out = {'park': [], 'fuel': []}
for theme, t in (('base', 'infrastructure'), ('places', 'place')):
    files = [f.path for f in s3.get_file_info(fs.FileSelector(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={t}/')) if f.path.endswith('.parquet')]
    with cf.ThreadPoolExecutor(8) as x:
        for r in (r for rows in x.map(scan, files) for r in rows):
            b = r['bbox']
            if not (B[0] <= b['xmin'] <= B[2] and B[1] <= b['ymin'] <= B[3]): continue
            q = shapely.from_wkb(r['geometry'])
            if t == 'place' and r.get('basic_category') == 'gas_station' and (r['confidence'] or 0) >= .5: c = q.centroid; out['fuel'].append([c.x, c.y])
            if t == 'infrastructure' and r.get('class') == 'parking':
                if q.geom_type == 'MultiPolygon': q = max(q.geoms, key=lambda p: p.area)
                if q.geom_type == 'Polygon': out['park'].append(list(q.simplify(4e-6).exterior.coords)[:-1])
out['park'].sort(); out['fuel'].sort(); json.dump(out, open(sys.argv[1], 'w')); print({a: len(b) for a, b in out.items()})
