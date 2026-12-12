import json,math,struct,sys
from collections import Counter,defaultdict
g,out=sys.argv[1],sys.argv[2]
LAT0,LON0=43.717,-79.376
kx=111320*math.cos(math.radians(LAT0));ky=110574
def P(lat,lon):return((lon-LON0)*kx,-(lat-LAT0)*ky)
ways=[w for w in json.load(open(g+'/roads.json'))['elements'] if 'geometry' in w]
cnt=Counter()
for w in ways:
  n=w['nodes'];cnt.update(n);cnt[n[0]]+=1;cnt[n[-1]]+=1
def rdp(p,e):
  if len(p)<3:return p
  (ax,ay),(bx,by)=p[0],p[-1];dx,dy=bx-ax,by-ay;L=math.hypot(dx,dy);m=-1;k=0
  for i in range(1,len(p)-1):
    x,y=p[i];d=abs(dy*(x-ax)-dx*(y-ay))/L if L else math.hypot(x-ax,y-ay)
    if d>m:m,k=d,i
  return rdp(p[:k+1],e)[:-1]+rdp(p[k:],e) if m>e else [p[0],p[-1]]
pos={};adj=defaultdict(dict)
def ln(q):return sum(math.dist(q[i],q[i+1]) for i in range(len(q)-1))
def add(a,b,q):
  if a==b:return
  l=ln(q)
  if b not in adj[a] or l<adj[a][b][0]:
    adj[a][b]=(l,q);adj[b][a]=(l,q[::-1])
for w in ways:
  n=w['nodes'];q=[P(c['lat'],c['lon']) for c in w['geometry']]
  s=0
  for i in range(1,len(n)):
    if cnt[n[i]]>1:
      pos[n[s]]=q[s];pos[n[i]]=q[i];add(n[s],n[i],q[s:i+1]);s=i
# merge nodes of degree 2
for v in list(adj):
  if len(adj[v])==2:
    a,b=adj[v]
    if a!=b and b not in adj[a]:
      q=adj[a][v][1]+adj[v][b][1][1:]
      del adj[a][v],adj[b][v],adj[v];add(a,b,q)
seen=set();best=[]
for v in adj:
  if v in seen:continue
  st=[v];seen.add(v);c=[]
  while st:
    u=st.pop();c.append(u)
    for t in adj[u]:
      if t not in seen:seen.add(t);st.append(t)
  if len(c)>len(best):best=c
ix={v:i for i,v in enumerate(best)}
edges=[]
for v in best:
  for t,(l,q) in adj[v].items():
    if ix[v]<ix[t]:edges.append((ix[v],ix[t],rdp(q,9)[1:-1]))
tw=[]
for t in json.load(open(g+'/towers.json'))['elements']:
  try:L=int(float(t['tags']['building:levels']))
  except:continue
  if 10<=L<=110 and 'center' in t:
    x,z=P(t['center']['lat'],t['center']['lon']);tw.append((round(x),round(z),L))
a=[]
for v in best:a+=[round(c) for c in pos[v]]
pts=[c for e in edges for p in e[2] for c in map(round,p)]
b=struct.pack('<4I',len(best),len(edges),len(pts)//2,len(tw))+struct.pack(f'<{len(a)}h',*a)
b+=struct.pack(f'<{3*len(edges)}H',*[x for e in edges for x in(e[0],e[1],len(e[2]))])
b+=struct.pack(f'<{len(pts)}h',*pts)+struct.pack(f'<{3*len(tw)}h',*[x for t in tw for x in t])
open(out,'wb').write(b)
xs=a[::2];zs=a[1::2]
print(len(best),'of',len(adj),'nodes',len(edges),'edges',len(pts)//2,'pts',len(tw),'towers',len(b),'bytes',min(xs),max(xs),min(zs),max(zs))
print('km',sum(ln(adj[best[e[0]]][best[e[1]]][1]) for e in edges)/1000, 'tallest',sorted(tw,key=lambda t:-t[2])[:4])
for n,la,lo in[('York U',43.7735,-79.5019),('Union',43.6452,-79.3806),('HighPark',43.6465,-79.4637),('Bluffs',43.7110,-79.2320),('Zoo',43.8177,-79.1859)]:print(n,*map(round,P(la,lo)))
