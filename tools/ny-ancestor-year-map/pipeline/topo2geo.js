const fs=require('fs');const t=JSON.parse(fs.readFileSync(process.argv[2]));const {scale:s,translate:o}=t.transform;
const A=t.arcs.map(a=>{let x=0,y=0;return a.map(p=>[(x+=p[0])*s[0]+o[0],(y+=p[1])*s[1]+o[1]])});
const R=r=>{let c=[];for(const i of r){const a=i<0?[...A[~i]].reverse():A[i];c.push(...(c.length?a.slice(1):a))}return c};
const f=t.objects.states.geometries.map(g=>({type:'Feature',properties:g.properties,geometry:{type:'MultiPolygon',coordinates:(g.type=='Polygon'?[g.arcs]:g.arcs).map(p=>p.map(R))}}));
fs.writeFileSync(process.argv[3],JSON.stringify({type:'FeatureCollection',features:f}));
