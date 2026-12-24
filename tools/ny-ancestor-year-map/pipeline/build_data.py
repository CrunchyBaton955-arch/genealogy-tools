"""Builds data/data.json. Run pipeline/fetch.sh first.

Usage: python3 pipeline/build_data.py [output.json]   (default: work/data.json, so the committed copy is not overwritten)
"""
import shapefile,io,zipfile,glob,json,re,sys,warnings,collections,subprocess,os,csv
warnings.filterwarnings('ignore')
from shapely.geometry import shape,box,Point,mapping,MultiPolygon,LineString
from shapely.ops import transform,unary_union,linemerge,polylabel
from shapely.strtree import STRtree
from shapely import make_valid
from pyproj import CRS,Transformer
TOOL=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))+'/'
D=TOOL+'downloads/';O=TOOL+'work/';os.makedirs(O,exist_ok=True)
OUT=sys.argv[1] if len(sys.argv)>1 else O+'data.json'
L=CRS.from_proj4('+proj=aea +lat_1=41 +lat_2=44.5 +lat_0=42.75 +lon_0=-75.8 +datum=NAD83 +units=m')
T=Transformer.from_crs('EPSG:4269',L,always_xy=True).transform
def P(x,y,z=None):
    a,b=T(x,y);return a,[-i for i in b] if hasattr(b,'__len__') else -b
win=box(-81.5,39.9,-70.3,45.9); U=50.0; wide=box(-88,36.2,-65,49.5)
def polys(g):
    g=make_valid(g)
    if g.geom_type=='Polygon':return [g]
    return [q for p in getattr(g,'geoms',[]) for q in polys(p)] if hasattr(g,'geoms') else []
def MP(g): return MultiPolygon(polys(g))
def path(g,tol,minarea=0):
    out=[]
    for p in polys(g.simplify(tol)):
        if p.area<minarea: continue
        for r in [p.exterior,*p.interiors]:
            out.append(ring(r.coords,True))
    return ''.join(out)
def ring(c,close):
    s='';px=py=None
    for x,y in c:
        x=round(x/U);y=round(y/U)
        if px is None: s=f'M{x} {y}l'; first=1
        elif (x,y)!=(px,py):
            s+=('' if first else ' ')+f'{x-px} {y-py}'; first=0
        px,py=x,y
    if s.endswith('l'): return ''
    return s+('z' if close else '')
def rd(zp):
    Z=zipfile.ZipFile(zp);n=[x for x in Z.namelist() if x.endswith('.shp')][0][:-4]
    return shapefile.Reader(shp=io.BytesIO(Z.read(n+'.shp')),dbf=io.BytesIO(Z.read(n+'.dbf')),shx=io.BytesIO(Z.read(n+'.shx')))
# land
subprocess.run(['node',TOOL+'pipeline/topo2geo.js',D+'ne/us.json',O+'states.json'],check=True)
us=[shape(f['geometry']) for f in json.load(open(O+'states.json'))['features']]
us=[MP(transform(P,MP(g).intersection(wide))) for g in us if g.intersects(wide)]
ca=[MP(transform(P,MP(shape(f['geometry'])).intersection(wide))) for f in json.load(open(D+'ne/adm1.geojson'))['features'] if f['properties'].get('iso_a2')=='CA' and shape(f['geometry']).intersects(wide)]
gl=unary_union([MP(transform(P,MP(shape(f['geometry'])).intersection(wide))) for f in json.load(open(D+'ne/lakes.geojson'))['features'] if f['properties'].get('name') in('Lake Ontario','Lake Erie','Lake Huron','Lake Saint Clair','Lake Simcoe') and shape(f['geometry']).intersects(wide)])
ca=[MP(g.difference(gl)) for g in ca]
land=unary_union(us); print('land',gl.area)
out={'land':path(unary_union([land]+ca),150,2e5),'states':''.join(path(g,150,2e5) for g in us)}
# counties
r=shapefile.Reader(D+'nb/NY_AtlasHCB/NY_Historical_Counties/NY_Historical_Counties.shp',encoding='latin1')
V=[]
for sr in r.iterShapeRecords():
    d=sr.record.as_dict()
    if d['STATE']!='NY' or d['ID'] in('nys_cornwall','nys_dukes'):continue
    g=MP(transform(P,shape(sr.shape.__geo_interface__)))
    c=MP(g.intersection(land))
    if c.is_empty: continue
    e=99991231 if d['END_N']>=20001231 else d['END_N']
    V.append(dict(id=d['ID'],name=d['NAME'].replace(' (ext)',''),s=d['START_N'],e=e,g=g,c=c,chg=d['CHANGE']))
print(len(V))
json.dump({'type':'FeatureCollection','features':[{'type':'Feature','properties':{'i':i},'geometry':mapping(v['c'])} for i,v in enumerate(V)]},open(O+'cty.geojson','w'))
subprocess.run(['npx','mapshaper',O+'cty.geojson','-simplify','dp','interval=180','keep-shapes','-filter-islands','min-area=300000','remove-empty','-o',O+'cty.topo.json','format=topojson','no-quantization'],check=True,cwd=TOOL)
t=json.load(open(O+'cty.topo.json'))
arcs=[]
for a in t['arcs']:
    o=[];px=py=0
    for x,y in a:
        x=round(x/U);y=round(y/U)
        if o and (x,y)==(px,py):continue
        o+= [x-px,y-py];px,py=x,y
    arcs.append(o)
gs=list(t['objects'].values())[0]['geometries'];vs=[None]*len(V)
for g in gs:
    i=g['properties']['i'];v=V[i];A=g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]
    big=max(polys(v['c']),key=lambda p:p.area)
    try:p=polylabel(big.simplify(300),800)
    except Exception:p=big.representative_point()
    vs[i]=[v['id'][4:],v['name'].title(),v['s'],v['e'],round(p.x/U),round(p.y/U),round(big.exterior.distance(p)/U),A]
assert all(vs),[V[i]['id'] for i,x in enumerate(vs) if not x]
# stable colours: neighbours in any shared year differ
ids=sorted({v['id'][4:] for v in V});adj=collections.defaultdict(set)
tr=STRtree([v['g'] for v in V])
for i,v in enumerate(V):
    for j in tr.query(v['g'].buffer(200)):
        w=V[j]
        if w['id']!=v['id'] and w['s']<=v['e'] and v['s']<=w['e'] and v['g'].buffer(200).intersection(w['g']).area>5e5: adj[v['id'][4:]].add(w['id'][4:]);adj[w['id'][4:]].add(v['id'][4:])
col={}
while len(col)<len(ids):
    n=max((x for x in ids if x not in col),key=lambda x:(len({col[a] for a in adj[x] if a in col}),len(adj[x])))
    used=collections.Counter(col.values());col[n]=min((c for c in range(9) if c not in {col.get(a) for a in adj[n]}),key=lambda c:(c>4,used[c]))
print('colours',max(col.values())+1)
out['arcs']=arcs;out['cv']=vs;out['col']=col
# history per point
def hist(x,y):
    p=Point(x,y)
    near=[V[j] for j in tr.query(p.buffer(4000))]
    yrs=sorted({v['s']//10000 for v in near}|{v['e']//10000+0 for v in near if v['e']<9e7})
    h=[];last='?'
    for Y in yrs:
        k=Y*10000+1231
        act=[v for v in near if v['s']<=k<=v['e']]
        c=[v for v in act if v['g'].contains(p)]
        if not c and act:
            b=min(act,key=lambda v:v['g'].distance(p))
            if b['g'].distance(p)<3500:c=[b]
        n=c[0]['id'][4:] if c else ''
        if n!=last:h.append((Y,n));last=n
    return ';'.join(f'{a}{b}' for a,b in h)
# gazetteer
cn={};gn=[]
f=open(glob.glob(D+'gnis/Text/*.txt')[0],encoding='utf-8-sig')
for q in csv.DictReader(f,delimiter='|',quoting=csv.QUOTE_NONE):
    if q['state_numeric']!='36':continue
    cn[q['county_numeric']]=q['county_name']
    if q['feature_class']!='Populated Place':continue
    x,y=float(q['prim_long_dec']),float(q['prim_lat_dec'])
    if not x:continue
    n=q['feature_name'];hs='(historical)' in n
    gn.append([n.replace(' (historical)','').strip(),q['county_name'],x,y,'x' if hs else 'h'])
cs=[]
for ln in open(D+'gaz/cousub.txt',encoding='utf-8').read().splitlines()[1:]:
    q=[a.strip() for a in ln.split('\t')];m=re.match(r'(.*) (city|town|borough)$',q[3])
    if m:cs.append([m[1],cn[q[1][2:5]],float(q[10]),float(q[9]),'t' if m[2]=='town' else 'c'])
pl=[]
modern=[(re.sub('^nys_','',v['id']),v['g']) for v in V if v['e']>9e7]
for ln in open(D+'gaz/place.txt',encoding='utf-8').read().splitlines()[1:]:
    q=[a.strip() for a in ln.split('\t')];m=re.match(r'(.*) (city|village|CDP)( \(.*\))?$',q[3])
    if m and m[2]!='CDP':pl.append([m[1],None,float(q[11]),float(q[10]),'c' if m[2]=='city' else 'v'])
norm=lambda s:re.sub(r'[^a-z0-9]','',re.sub(r'\bsaint\b','st',s.lower()))
id2={}
for i,_ in modern:
    id2[i]=next(v for v in cn.values() if norm(v.replace(' County',''))==norm(i))
for p in pl:
    pt=Point(P(p[2],p[3]));p[1]=id2[min(modern,key=lambda m:m[1].distance(pt))[0]]
best={};rank={'c':0,'v':1,'h':2,'t':3,'x':4}
civ=collections.defaultdict(set)
for p in cs+pl+gn:
    k=(norm(p[0]),p[1])
    civ[k].add(p[4])
    if k not in best or rank[p[4]]<rank[best[k][4]]:best[k]=p
HS={};G=[];mid={v:k for k,v in id2.items()}
for k,p in sorted(best.items()):
    x,y=P(p[2],p[3]);h=hist(x,y);hi=HS.setdefault(h,len(HS))
    fl='c' if civ[k]&{'c','v','t'} else p[4]
    G.append(f"{p[0]}|{mid[p[1]]}|{round(x/U)}|{round(y/U)}|{fl}|{hi}")
out['gaz']='\n'.join(G);out['hist']=list(HS);print('gaz',len(G),'hist',len(HS))
# water
gate={'Great Sacandaga Lk':1930,'Stillwater Reservoir':1925,'Ashokan':1915,'Pepacton':1955,'Neversink Res':1954,'Rondout Res':1950,'Schoharie Res':1926,'Cannonsville':1964,'Delta Res':1912,'Allegheny Res':1965,'Hinckley Res':1915,'New Croton':1906}
# Names used elsewhere too, so the county is needed. The Census Bureau calls Kensico Reservoir by the lake it drowned, Rye Lake.
gate_in={('Indian Lk','041'):1898,('Rye Lk','119'):1917}
W=collections.defaultdict(list);drop=set()
for z in sorted(glob.glob(D+'tiger/*.zip')):
    fp=re.search(r'_36(\d{3})_areawater',z)[1]
    for sr in rd(z).iterShapeRecords():
        d=sr.record.as_dict();n=d['FULLNAME'];m=d['MTFCC']
        if d['AWATER']<90000 and not n.startswith('Great Sac'):continue
        if 'Ontario' in n or 'Lk Erie' in n or m in('H2051','H2053') :continue
        y=0
        for a,b in gate.items():
            if n.startswith(a):y=b
        y=gate_in.get((n,fp),y)
        if not y and (m=='H2040' or re.search(r'Res(v|\b|er)',n)):
            drop.add(n);continue
        W[(y,'r' if m[:2]=='H3' else 'l')].append(transform(P,shape(sr.shape.__geo_interface__)))
print('dropped reservoirs',len(drop))
missing=(set(gate.values())|set(gate_in.values()))-{y for y,k in W}
assert not missing,f'no water found for the reservoirs of {sorted(missing)}'
out['water']=[]
for (y,k),g in sorted(W.items()):
    u=unary_union([make_valid(a) for a in g]).buffer(15).buffer(-15)
    big=path(MultiPolygon([p for p in polys(u) if p.area>=(6e5)]),70,6e5)
    small=path(MultiPolygon([p for p in polys(u) if 1.5e5<=p.area<6e5]),60,1.5e5) if not y else ''
    out['water'].append([y,big,small]);print(y,k,len(big),len(small))
# rivers, light lines
R=[]
A5=CRS.from_wkt(open(D+'atack/canals/19thC_Canals_March2017.prj').read());TA=Transformer.from_crs(A5,L,always_xy=True).transform
def PA(x,y,z=None):
    a,b=TA(x,y);return a,[-i for i in b] if hasattr(b,'__len__') else -b
def lines(g):
    return [g] if g.geom_type=='LineString' else [q for p in getattr(g,'geoms',[]) for q in lines(p)]
def lpath(gs,tol):
    m=linemerge([l for g in gs for l in lines(g)]) if gs else None
    return ''.join(ring(l.simplify(tol).coords,False) for l in (lines(m) if m else []))
for fn in('rivers','rivers_na'):
    for f in json.load(open(D+f'ne/{fn}.geojson'))['features']:
        if f['geometry'] and 'Lake' not in (f['properties'].get('featurecla') or ''):
            g=shape(f['geometry'])
            if g.intersects(win):R.append(transform(P,g.intersection(win)))
out['rivers']=lpath([unary_union(R)],120)
nyb=unary_union([v['g'] for v in V if v['e']>9e7]).buffer(3000)
ny=nyb.simplify(500)
C=[]
for sr in shapefile.Reader(D+'atack/canals/19thC_Canals_March2017.shp',encoding='latin1').iterShapeRecords():
    d=sr.record.as_dict();g=transform(PA,shape(sr.shape.__geo_interface__))
    if g.intersects(ny) and not re.search('Lehigh|Pennsyl|Morris|Raritan',d['NAME']):C.append([d['OPENED'],d['CLOSED'],d['NAME'],lpath([g],60)]);print(d['NAME'],d['OPENED'],d['CLOSED'],round(g.length/1000),[round(c/U) for c in g.bounds])
out['canals']=C
RR=collections.defaultdict(list)
s=shapefile.Reader(D+'atack/rr/RR1826-1911Modified103123.shp',encoding='latin1')
for i in range(len(s)):
    d=s.record(i)
    if d['STATENAM'] not in('New York',):continue
    # ExactDate is the opening year, given for every line to 1845. InOpBy is the year of the first map that shows a line.
    RR[d['ExactDate'] or d['InOpBy']].append(transform(PA,shape(s.shape(i).__geo_interface__)))
out['rail']=[[y,lpath(g,90)] for y,g in sorted(RR.items())];print('rail',[ (y,len(p)) for y,p in out['rail']])
b=ny.bounds;out['bbox']=[round(c/U) for c in b]
json.dump(out,open(OUT,'w'),separators=(',',':'),ensure_ascii=False)
print({k:len(json.dumps(v)) for k,v in out.items()})
