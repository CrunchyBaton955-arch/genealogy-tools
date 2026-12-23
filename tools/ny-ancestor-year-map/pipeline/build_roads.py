"""Adds today's highways (Natural Earth 1:10m roads) to work/data.json. Run after build_data.py."""
import json,os
from shapely.geometry import shape,box
from shapely.ops import transform,unary_union,linemerge
from pyproj import CRS,Transformer
TOOL=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
D=TOOL+'downloads/';O=TOOL+'work/';U=50.0
L=CRS.from_proj4('+proj=aea +lat_1=41 +lat_2=44.5 +lat_0=42.75 +lon_0=-75.8 +datum=NAD83 +units=m')
T=Transformer.from_crs('EPSG:4269',L,always_xy=True).transform
def P(x,y,z=None):
    a,b=T(x,y);return a,[-i for i in b]
ny=[f for f in json.load(open(O+'states.json'))['features'] if f['properties'].get('name')=='New York']
assert len(ny)==1
ny=transform(P,shape(ny[0]['geometry'])).buffer(1500).simplify(300)
win=box(-81,40,-71,46);G=([],[])
for f in json.load(open(D+'ne/roads.geojson'))['features']:
    p=f['properties']
    if not f['geometry'] or p['type'] not in('Major Highway','Beltway','Secondary Highway'):continue
    g=shape(f['geometry'])
    if not g.intersects(win):continue
    g=transform(P,g.intersection(win)).intersection(ny)
    if not g.is_empty:G[p['type']=='Secondary Highway'].append(g)
def lines(g):return [g] if g.geom_type=='LineString' else [q for p in getattr(g,'geoms',[]) for q in lines(p)]
def path(gs):
    s=''
    for l in lines(linemerge([q for q in lines(unary_union(gs))])):
        c=[]
        for x,y in l.simplify(120).coords:
            q=(round(x/U),round(y/U))
            if not c or c[-1]!=q:c.append(q)
        if len(c)>1:s+=f'M{c[0][0]} {c[0][1]}l'+' '.join(f'{b[0]-a[0]} {b[1]-a[1]}' for a,b in zip(c,c[1:]))
    return s
d=json.load(open(O+'data.json'));d['roads']=[path(g) for g in G]
json.dump(d,open(O+'data.json','w'),separators=(',',':'),ensure_ascii=False)
print('roads',[len(g) for g in G],[len(p) for p in d['roads']])
