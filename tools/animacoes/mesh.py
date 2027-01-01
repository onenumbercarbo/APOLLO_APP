# uso: python3 mesh.py <pasta do MakeHuman>/makehuman/data/   -> gera man.json
import json,sys,numpy as np
D=sys.argv[1].rstrip('/')+'/'
V=[];F=[];g=None
for l in open(D+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v':V.append([float(x) for x in p[1:4]])
    elif p[0]=='g':g=p[1]
    elif p[0]=='f':F.append((g,[int(x.split('/')[0])-1 for x in p[1:]]))
V=np.array(V)
def tgt(f):
    d=np.zeros_like(V)
    for l in open(D+'targets/'+f):
        if l[0]=='#' or not l.strip():continue
        p=l.split();d[int(p[0])]=[float(x) for x in p[1:4]]
    return d
v=V+tgt('macrodetails/caucasian-male-young.target')+1.3*tgt('macrodetails/universal-male-young-maxmuscle-averageweight.target')-.3*tgt('macrodetails/universal-male-young-averagemuscle-averageweight.target')+tgt('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions.target')*.7
for s in 'lr': v+=.35*tgt(f'armslegs/{s}-upperarm-muscle-incr.target')
v+=.3*tgt('torso/torso-muscle-pectoral-incr.target')
n=len(V)
sk=json.load(open(D+'rigs/default.mhskel'));J={k:v[i].mean(0) for k,i in sk['joints'].items()}
keep={}
for k,b in sk['bones'].items():
    if not any(k.startswith(x) for x in('levator','orb','ocul','oris','ris','temporalis','tongue','jaw','eye','special','breast','toe')): keep[k]=b
def up(k):
    while k and k not in keep:k=sk['bones'][k]['parent']
    return k
W=np.zeros((n,len(keep)));idx={k:i for i,k in enumerate(keep)}
for b,x in json.load(open(D+'rigs/default_weights.mhw'))['weights'].items():
    t=up(b) or 'root'
    for i,w in x:W[i,idx[t]]+=w
# toes -> foot already; massa
def mag(f,z=None):
    d=np.linalg.norm(tgt(f),axis=1);return np.clip(d/(np.percentile(d[d>1e-4],55)),0,1)
ss=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
M={}
M['chest']=mag('torso/torso-muscle-pectoral-incr.target');M['lats']=mag('torso/torso-muscle-dorsi-incr.target')
ua=mag('armslegs/l-upperarm-muscle-incr.target')+mag('armslegs/r-upperarm-muscle-incr.target');M['uarm']=ua
M['delts']=mag('armslegs/l-upperarm-shoulder-muscle-incr.target')+mag('armslegs/r-upperarm-shoulder-muscle-incr.target')
M['farm']=mag('armslegs/l-lowerarm-muscle-incr.target')+mag('armslegs/r-lowerarm-muscle-incr.target')
M['uleg']=mag('armslegs/l-upperleg-muscle-incr.target')+mag('armslegs/r-upperleg-muscle-incr.target')
M['lleg']=mag('armslegs/l-lowerleg-muscle-incr.target')+mag('armslegs/r-lowerleg-muscle-incr.target')
M['glutes']=mag('buttocks/buttocks-volume-incr.target')
mk=list(M);A=np.hstack([v,W,np.array([M[k] for k in mk]).T])
def cc(A,Q):
    Q=np.array(Q);P=A[:,:];fp=P[Q].mean(1);e=np.sort(np.stack([Q,np.roll(Q,-1,1)],2).reshape(-1,2),1)
    u,inv,c=np.unique(e,axis=0,return_inverse=True,return_counts=True);inv=inv.ravel()
    ef=np.zeros((len(u),A.shape[1]));np.add.at(ef,inv,np.repeat(fp,4,0))
    mid=P[u].mean(1);ep=np.where((c==2)[:,None],(mid*2+ef)/4,mid)
    m=len(A);val=np.zeros(m);np.add.at(val,Q.ravel(),1);fs=np.zeros_like(A);np.add.at(fs,Q.ravel(),np.repeat(fp,4,0))
    es=np.zeros_like(A);en=np.zeros(m);
    for k in(0,1):np.add.at(es,u[:,k],mid);np.add.at(en,u[:,k],1)
    vv=np.maximum(val,1)[:,None];nv=(fs/vv+2*es/np.maximum(en,1)[:,None]+(vv-3)*P)/vv
    b=np.zeros(m,bool);b[u[c==1].ravel()]=True
    bs=np.zeros_like(A);
    for a,d in((0,1),(1,0)):np.add.at(bs,u[c==1][:,a],mid[c==1])
    nv[b]=bs[b]/4+P[b]/2
    nv[val==0]=P[val==0]
    N=np.vstack([nv,ep,fp]);ei=inv.reshape(-1,4)+m;fi=np.arange(len(Q))+m+len(u)
    return N,np.concatenate([np.stack([Q[:,k],ei[:,k],fi,ei[:,(k-1)%4]],1) for k in range(4)])
def part(fs,lv=1):
    Q=np.array([f if len(f)==4 else f+[f[-1]] for f in fs]);X=A;
    for _ in range(lv):X,Q=cc(X,Q)
    u,i=np.unique(Q,return_inverse=True);return X[u],i.reshape(-1,4)
y=v[:,1];hipy=J['upperleg01.L____head'][1];kn=J['lowerleg01.L____head'][1]
def out(X,Q):
    w=X[:,3:3+len(keep)];o=np.argsort(-w,1)[:,:4];ww=np.take_along_axis(w,o,1);ww/=ww.sum(1,keepdims=True)
    tri=np.concatenate([Q[:,[0,1,2]],Q[:,[0,2,3]]])
    return dict(p=np.round(X[:,:3],4).ravel().tolist(),i=tri.ravel().tolist(),si=o.ravel().tolist(),sw=np.round(ww,4).ravel().tolist(),m={k:np.round(np.clip(X[:,3+len(keep)+j],0,1),3).tolist() for j,k in enumerate(mk)})
body=[f for g,f in F if g=='body'];sh=[f for g,f in F if g=='helper-tights' and all(hipy*.0+kn+(hipy-kn)*.3<y[i]<hipy+1.5 and abs(v[i,0])<2.5 for i in f)]
ey=[f for g,f in F if g in('helper-l-eye','helper-r-eye')]
print('hip',hipy,'knee',kn)
o=dict(body=out(*part(body)),shorts=out(*part(sh)),eyes=out(*part(ey)),bones=[dict(n=k,p=up(b['parent']) if b['parent'] else None,h=J[b['head']].round(4).tolist(),t=J[b['tail']].round(4).tolist()) for k,b in keep.items()])
json.dump(o,open('man.json','w'))
print(len(o['body']['p'])//3,len(sh),v[[i for f in body for i in f]].min(0),v[[i for f in body for i in f]].max(0))
for k in['root','upperleg01.L','lowerleg01.L','foot.L','upperarm01.L','lowerarm01.L','wrist.L','spine01','neck01','head']:print(k,J[k+'____head'].round(2))
