"""Fit service shapes to the carriageways in the OSM game extract.

The feed can trace stop poles on the pavement, not wheel positions. Match a
continuous sequence of directed lanes instead of steering at each GTFS vertex.
Requires Shapely 2. Units in this file are local metres.
"""
from math import hypot
from shapely import LineString, STRtree

class Streets:
    def __init__(self, roads):
        self.items=[]
        for width,oneway,_,*values in roads:
            if width<4:
                continue
            points=list(zip(values[::2],values[1::2]))
            for a,b in zip(points,points[1:]):
                for u,v in ([(a,b)] if oneway else [(a,b),(b,a)]):
                    x,z = v[0]-u[0],v[1]-u[1]
                    distance=hypot(x,z)
                    if distance<.1:
                        continue
                    self.items.append((LineString([u,v]), x/distance, z/distance, width))
        self.tree=STRtree([a[0] for a in self.items])

    def fit(self, item):
        route=LineString(item['path'])
        anchors=[(code,LineString(item['path'][:idx+1]).length if idx else 0) for code,idx in item['stops']]
        n=round(route.length/5)
        step=route.length/n
        layers=[]
        for i in range(n+1):
            t=i*step
            p=route.interpolate(t)
            lo=route.interpolate(max(t-10,0))
            hi=route.interpolate(t+10)
            dx,dz=hi.x-lo.x,hi.y-lo.y
            size=max(1,hypot(dx,dz))
            options=[]
            for j in self.tree.query(p,predicate='dwithin',distance=19):
                edge,ux,uz,w=self.items[j]
                q=edge.interpolate(edge.project(p))
                inset=max(0,w*.5-1.85)
                x,z=q.x-inset*uz,q.y+inset*ux
                angle=1-(ux*dx+uz*dz)/size
                error=.12*((x-p.x)**2+(z-p.y)**2)+angle*21+(15 if w<6 else 0)
                if i:
                    cost,prev=min((v[0]+1.8*(hypot(x-a,z-b)-step)**2+
                                   1.5*((x-a-ux*step)**2+(z-b-uz*step)**2),k)
                                  for k,v in enumerate(layers[-1]) for a,b in [v[1:3]])
                else:
                    cost,prev=0,0
                options.append((cost+error,x,z,prev))
            if not options:
                raise ValueError(f"No road near {item['id']} at {p}")
            layers.append(sorted(options)[:12])
        k=0
        points=[]
        for opts in reversed(layers):
            _,x,z,k=opts[k]
            points.append((x,z))
        points.reverse()
        # A compact, gently rounded path. Preserve the stop samples explicitly.
        required=[round(d/step) for code,d in anchors]
        out=[]
        for i,p in enumerate(points):
            near=points[max(i-1,0):i+2]
            x,z=[round((sum(a)+p[j])/(len(near)+1),1) for j,a in enumerate(zip(*near))]
            if out and out[-1]==[x,z]:
                continue
            out.append([x,z])
            if i in required:
                item['stops'][required.index(i)][1]=len(out)-1
        item['path']=out
        assert item['stops'][-1][1]==len(out)-1
        assert max(hypot(a-c,b-d) for (a,b),(c,d) in zip(out,out[1:]))<15
