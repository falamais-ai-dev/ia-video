"""Monta Ele.vrm e Ela.vrm a partir dos modelos CC0 do VRoid (HairSample_Male e Sendagaya Shino).
Roupa nova feita da malha do corpo: afasta da pele, alisa como tecido e corta na gola, na manga e na barra."""
from glb import *
from PIL import ImageDraw,ImageFilter,ImageChops
from scipy.sparse import coo_matrix,diags
import sys
A='POSITION NORMAL TEXCOORD_0 JOINTS_0 WEIGHTS_0'.split()
def hx(s): s=s.lstrip('#');return np.array([int(s[i:i+2],16) for i in(0,2,4)],float)

def corpo(g):
    m=next(m for m in g.j['meshes'] if m['name']=='Body.baked');p=m['primitives'][0]
    return m,{k:g.acc(p['attributes'][k]) for k in A},[g.acc(q['indices']).reshape(-1,3).astype(np.int64) for q in m['primitives']]

def solda(P,I):
    u,ini,w=np.unique(np.round(P,5),axis=0,return_index=True,return_inverse=True);return ini,w.ravel()[I]
def normais(P,I):
    n=np.zeros_like(P);f=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]])
    for k in range(3): np.add.at(n,I[:,k],f)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def sub(P,I,W):
    """divide cada triângulo em 4 (W = pesos densos por osso)"""
    e=np.sort(np.r_[I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]],1);u,w=np.unique(e,axis=0,return_inverse=True);w=w.ravel()+len(P);n=len(I)
    a,b,c=w[:n],w[n:2*n],w[2*n:]
    return np.r_[P,(P[u[:,0]]+P[u[:,1]])/2],np.r_[np.c_[I[:,0],a,c],np.c_[a,I[:,1],b],np.c_[c,b,I[:,2]],np.c_[a,b,c]],np.r_[W,(W[u[:,0]]+W[u[:,1]])/2]
def corta(P,I,W,f):
    """fica com f<=0, cortando os triângulos na linha exata"""
    F=f(P);novoP,novoW=[P],[W];n=len(P);cache={};T=[]
    def meio(a,b):
        nonlocal n
        k=(min(a,b),max(a,b))
        if k not in cache:
            t=F[a]/(F[a]-F[b]);novoP.append((P[a]+(P[b]-P[a])*t)[None]);novoW.append((W[a]+(W[b]-W[a])*t)[None]);cache[k]=n;n+=1
        return cache[k]
    for t in I:
        d=F[t]<=0
        if d.all(): T.append(t);continue
        if not d.any(): continue
        q=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]
            if F[a]<=0: q.append(a)
            if (F[a]<=0)!=(F[b]<=0): q.append(meio(a,b))
        for i in range(1,len(q)-1): T.append([q[0],q[i],q[i+1]])
    P=np.concatenate(novoP);W=np.concatenate(novoW);T=np.array(T);u,w=np.unique(T,return_inverse=True)
    return P[u],w.reshape(-1,3),W[u]
def alisa(P,I,n,l=.5,fixo=None):
    N=len(P);r=np.r_[I[:,0],I[:,1],I[:,2],I[:,1],I[:,2],I[:,0]];c=np.r_[I[:,1],I[:,2],I[:,0],I[:,0],I[:,1],I[:,2]]
    M=coo_matrix((np.ones(len(r)),(r,c)),shape=(N,N)).tocsr();M.data[:]=1;M=diags(1/np.maximum(np.asarray(M.sum(1)).ravel(),1))@M
    for _ in range(n):
        Q=P+(M@P-P)*l
        if fixo is not None: Q[fixo]=P[fixo]
        P=Q
    return P

def pano(g,V,I,regiao,folga,corte,lis):
    """regiao(P)->bool dos triângulos de partida; folga(P)->quanto afasta; corte: funções f(P)<=0"""
    ini,J=solda(V['POSITION'],I);P=V['POSITION'][ini].astype(float);nj=int(V['JOINTS_0'].max())+1
    W=np.zeros((len(P),nj));np.add.at(W,(np.arange(len(P))[:,None],V['JOINTS_0'][ini].astype(int)),V['WEIGHTS_0'][ini])
    J=J[(J[:,0]!=J[:,1])&(J[:,1]!=J[:,2])&(J[:,0]!=J[:,2])];J=J[regiao(P[J].mean(1))];u,w=np.unique(J,return_inverse=True);P,J,W=P[u],w.reshape(-1,3),W[u]
    P,J,W=sub(P,J,W);pele=P.copy();n=normais(P,J)
    e=np.sort(np.r_[J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]],1);ue,ct=np.unique(e,axis=0,return_counts=True);bd=np.unique(ue[ct==1])
    P=alisa(P,J,lis,.5,bd)
    # garante folga por fora da pele depois de alisar
    P=P+n*(folga(pele)[:,None]+np.maximum(0,((pele-P)*n).sum(1))[:,None]);P=alisa(P,J,3,.5,bd)
    for f in corte: P,J,W=corta(P,J,W,f)
    return P,J,W

def cai(P,y1,xm,z0,queda):
    """tecido pendurado: de cada altura para baixo o raio só diminui devagar, sem grudar no corpo"""
    A=72;dy=.01;t=np.arctan2(P[:,0],-(P[:,2]-z0));r=np.hypot(P[:,0],P[:,2]-z0);k=(P[:,1]<y1)&(abs(P[:,0])<xm);ys=np.arange(y1,P[k,1].min()-dy,-dy)
    from scipy.ndimage import gaussian_filter
    from scipy.interpolate import griddata,RegularGridInterpolator
    th=(np.arange(A)+.5)/A*2*np.pi-np.pi;q=np.r_[[np.c_[t[k]+o,(P[k,1])*4] for o in(-2*np.pi,0,2*np.pi)]].reshape(-1,2);v=np.tile(r[k],3)
    G=np.stack(np.meshgrid(th,ys*4),-1);R=griddata(q,v,G,'linear');N=griddata(q,v,G,'nearest');R=np.where(np.isnan(R),N,R);O=R.copy()
    for i in range(1,len(ys)): R[i]=np.maximum(R[i],R[i-1]-queda*dy)
    S=gaussian_filter(R,(2.5,3.),mode=('nearest','wrap'));S=np.maximum(S,O+.002);S=gaussian_filter(S,(1.,1.2),mode=('nearest','wrap'))
    th3=np.r_[th[-1]-2*np.pi,th,th[0]+2*np.pi];f=RegularGridInterpolator((-ys,th3),np.c_[S[:,-1],S,S[:,0]],bounds_error=False,fill_value=None)
    n=f(np.c_[-P[k,1],t[k]]);w=np.clip((y1-P[k,1])/.06,0,1)*np.clip((xm-abs(P[k,0]))/.02,0,1);n=np.maximum(n,r[k]);e=1+w*(n/np.maximum(r[k],1e-6)-1)
    Q=P.copy();Q[k,0]*=e;Q[k,2]=z0+(P[k,2]-z0)*e;return Q
def afasta(P,B,NB,d,y):
    """empurra o pano para fora de outra malha (a calça)"""
    from scipy.spatial import cKDTree
    T=cKDTree(B);P=P.copy()
    for _ in range(4):
        k=np.where(P[:,1]<y)[0];_,j=T.query(P[k],k=6);s=((P[k][:,None]-B[j])*NB[j]).sum(-1);m=np.maximum(0,d-s.min(1));P[k]+=NB[j[:,0]]*m[:,None]
    return P

def grava(g,m,P,J,W,uv,mat):
    n=normais(P,J);o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True)
    at={'POSITION':g.add(P.astype(np.float32),34962,True),'NORMAL':g.add(n.astype(np.float32),34962),'TEXCOORD_0':g.add(uv.astype(np.float32),34962),'JOINTS_0':g.add(o.astype(np.uint16),34962),'WEIGHTS_0':g.add(w.astype(np.float32),34962)}
    # malha própria com o mesmo esqueleto
    nd=next(i for i,x in enumerate(g.j['nodes']) if x.get('mesh') is not None and g.j['meshes'][x['mesh']] is m)
    g.j['meshes'].append({'name':'Roupa','primitives':[{'mode':4,'attributes':at,'indices':g.add(J.astype(np.uint32).reshape(-1),34963),'material':mat}]})
    k={x:v for x,v in g.j['nodes'][nd].items() if x!='children'};k['mesh']=len(g.j['meshes'])-1;k['name']='Roupa%d'%k['mesh'];g.j['nodes'].append(k)
    par=next((x for x in g.j['nodes'] if nd in x.get('children',[])),None);(par['children'] if par else g.j['scenes'][0]['nodes']).append(len(g.j['nodes'])-1)

def material(g,nome): return next(i for i,x in enumerate(g.j['materials']) if nome in x['name'])
def cor_mat(g,i,cor=None,sombra=None,**f):
    q=g.j['extensions']['VRM']['materialProperties'][i]
    lin=lambda c:[*(np.array(hx(c))/255).tolist(),1]
    if cor: q['vectorProperties']['_Color']=lin(cor)
    if sombra: q['vectorProperties']['_ShadeColor']=lin(sombra)
    q['floatProperties'].update(f)
def tinge(im,rampa,gama=1.,faixa=(2,98)):
    """troca a cor mantendo o desenho: luminância -> rampa de cores"""
    a=np.asarray(im).astype(float);l=a[...,:3]@[.3,.59,.11];v=l[a[...,3]>128];lo,hi=np.percentile(v,faixa);k=np.clip((l-lo)/max(hi-lo,1),0,1)**gama
    xs=np.linspace(0,1,len(rampa));r=np.array([hx(c) for c in rampa]);o=np.stack([np.interp(k,xs,r[:,i]) for i in range(3)]+[a[...,3]],-1)
    return Image.fromarray(o.astype(np.uint8),'RGBA')

S=2048
def tela(cor): return Image.new('RGBA',(S,S),tuple(int(v) for v in hx(cor))+(255,))
def dobras(im,tr,cor,larg,borra,a):
    """sombras de dobra pintadas à mão: lista de curvas em (x,y) do mundo já convertidas para pixel"""
    m=Image.new('L',im.size,0);d=ImageDraw.Draw(m)
    for pts,w in tr:
        q=np.array(pts,float);t=np.linspace(0,1,40)[:,None];c=(1-t)**2*q[0]+2*t*(1-t)*q[1]+t*t*q[2]
        for i,(x,y) in enumerate(c): r=w*larg*np.sin(np.pi*min(1,(i+1)/40))**.7;d.ellipse([x-r,y-r,x+r,y+r],fill=int(255*a))
    m=m.filter(ImageFilter.GaussianBlur(borra));im.paste(Image.new('RGBA',im.size,tuple(int(v) for v in hx(cor))+(255,)),(0,0),m);return im

def olhos(g,ax,ay,cy,cx=.044,r=.050,boca=0,curto=.2,largo=.1,sorri=()):
    """abre os olhos: aumenta a região em volta de cada um, levando junto todas as expressões"""
    m=next(m for m in g.j['meshes'] if m['name']=='Face.baked');feito=set()
    def warp(P):
        Q=P.copy().astype(float);s=np.sign(P[:,0])
        for lado in(1,-1):
            d=np.stack([P[:,0]-lado*cx,P[:,1]-cy],1);k=np.clip(1-(np.hypot(d[:,0]/1.25,d[:,1])/r)**2,0,1);k=k*k*(3-2*k)*(P[:,2]<-.03)*(s==lado)
            Q[:,0]+=d[:,0]*ax*k;Q[:,1]+=d[:,1]*ay*k
        # queixo mais curto e bochecha mais redonda
        f=np.clip((-.02-P[:,2])/.04,0,1);q=np.clip((boca-P[:,1])/.02,0,1)
        Q[:,1]+=(boca-P[:,1])*curto*q*f;b=np.exp(-((P[:,1]-(boca-.004))/.026)**2);Q[:,0]*=1+largo*b*np.clip((abs(P[:,0])-.012)/.02,0,1)
        return Q
    for p in m['primitives']:
        i=p['attributes']['POSITION']
        if i in feito: continue
        feito.add(i);P=g.acc(i)
        nm=m.get('extras',p.get('extras',{})).get('targetNames') or p.get('extras',{}).get('targetNames') or []
        for nome,peso in sorri:
            z=[j for j,x in enumerate(nm) if x.endswith(nome)]
            if not z: print('sem',nome,nm[:60]);continue
            k=p['targets'][z[0]]['POSITION']
            if 'bufferView' in g.j['accessors'][k]: P=P+g.acc(k)*peso
        Q=warp(P)
        troca(g,i,Q.astype(np.float32))
        for t in p.get('targets',[]):
            k=t['POSITION']
            if k in feito: continue
            feito.add(k);D=g.acc(k) if 'bufferView' in g.j['accessors'][k] else None
            if D is not None: troca(g,k,(warp(P+D)-Q).astype(np.float32))
def troca(g,i,arr):
    a=g.j['accessors'][i];n=g.add(arr,34962 if False else None,True);g.j['accessors'][i]=g.j['accessors'].pop();assert n==len(g.j['accessors'])

def veste(orig,saida,c):
    g=G(orig);m,V,L=corpo(g);P0=V['POSITION']
    # ---------- camiseta ----------
    pesc=c['pesc'];ombro=c['ombro'];manga=c['manga'];barra=c['barra']
    gola=lambda P,ab=c['gola']:ab-np.sqrt((P[:,0]/1.0)**2+((P[:,2]-pesc[1])/.92)**2+(np.minimum(0,P[:,1]-(pesc[0]+.018-.20*np.maximum(0,pesc[1]-P[:,2])))/.95)**2)
    tronco=lambda P:(P[:,1]>barra-.05)&(abs(P[:,0])<manga+.04)&(P[:,1]>barra-.05)
    def folga(P):
        cint=np.exp(-((P[:,1]-c['cint'])/.10)**2);man=np.clip((abs(P[:,0])-ombro)/(manga-ombro),0,1);b=np.clip((c['cint']-P[:,1])/.12,0,1)
        return .007+c['solto']*cint*(abs(P[:,0])<ombro)+.017*man+c.get('quadril',.004)*b
    P,J,W=pano(g,V,L[0],tronco,folga,[gola,lambda P:P[:,1]-pesc[0]-c.get('nuca',.075),lambda P:abs(P[:,0])-manga-.25*np.maximum(0,P[:,1]-c['by'])*.3,lambda P:barra-P[:,1]],c.get('lis',14))
    P=cai(P,c['by']-.02,ombro*1.06,c.get('z0',.0),c['queda'])
    if c.get('calca_pronta'):
        q=[p for p in m['primitives'] if 'Bottoms' in g.j['materials'][p['material']]['name']][0];ini,JB=solda(g.acc(q['attributes']['POSITION']),g.acc(q['indices']).reshape(-1,3).astype(int));B=g.acc(q['attributes']['POSITION'])[ini].astype(float);NB=normais(B,JB);NB[:,1]=0;NB/=np.maximum(np.linalg.norm(NB,axis=1,keepdims=True),1e-6);u=np.unique(JB);P=afasta(P,B[u],NB[u],.012,barra+.12)
    x0,x1,y0,y1=-.5,.5,c['ty0'],c['ty0']+1.0;px=lambda P:np.c_[(P[:,0]-x0),(y1-P[:,1])]
    mt=material(g,'Tops');it=g.j['materials'][mt]['pbrMetallicRoughness']['baseColorTexture']['index'];ii=g.j['textures'][it]['source'];im=tela(c['camisa'])
    X=lambda x,y:((x-x0)*S,(y1-y)*S);ax=c['by']-c['cava']
    if c.get('mangas'):
        d=ImageDraw.Draw(im)
        for s in(1,-1):
            d.polygon([X(s*.055,pesc[0]+.10),X(s*(ombro*.60),pesc[0]-.055),X(s*(ombro+.004),ax-.02),X(s*(ombro+.004),ax-.12),X(s*.5,ax-.12),X(s*.5,y1)],fill=tuple(int(v) for v in hx(c['mangas']))+(255,))
    esc=lambda s:s
    tr=[]
    for s in(1,-1):
        o=s*ombro
        if not c.get('mangas'): tr+=[([X(o*.98,ax-.005),X(o*.75,ax-.045),X(o*.42,ax-.050)],1.)]
        tr+=[([X(o*.98,ax-.030),X(o*.88,ax-.10),X(o*.72,ax-.17)],.8),([X(o*1.02,ax+.01),X(o*1.15,ax+.045),X(o*1.18,ax+.085)],.9),
             ([X(o*.92,barra+.20),X(o*.80,barra+.13),X(o*.74,barra+.03)],.7),([X(s*(manga-.045),ax+.06),X(s*(manga-.055),ax+.03),X(s*(manga-.05),ax-.0)],.7)]
    msk=im.copy();im=dobras(im,tr,c['camisa_s'],9,7,.75)
    if c.get('mangas'):
        # dobra na manga usa o tom da manga
        a=np.asarray(msk);b=np.asarray(im).copy();k=(abs(a[...,:3].astype(int)-hx(c['mangas']))).sum(-1)<8;mm=dobras(msk.copy(),tr,c['mangas_s'],9,7,.75);b[k]=np.asarray(mm)[k];im=Image.fromarray(b)
    # pespontos da barra e da manga
    d=ImageDraw.Draw(im);cs=lambda c1:tuple(int(v) for v in hx(c1))+(255,)
    d.line([X(-.5,barra+.016),X(.5,barra+.016)],fill=cs(c['camisa_s']),width=3)
    for s in(1,-1): d.line([X(s*(manga-.014),y0),X(s*(manga-.014),y1)],fill=cs(c.get('mangas_s') or c['camisa_s']),width=3)
    g.setimg(ii,im.convert('RGB').convert('RGBA'))
    cor_mat(g,mt,'#ffffff',c['luz_s'],_ShadeToony=.9,_ShadeShift=-.12,_OutlineWidth=.09)
    m['primitives']=[p for p in m['primitives'] if not any(k in g.j['materials'][p['material']]['name'] for k in(['Tops','Accessory']+([] if c.get('calca_pronta') else ['Bottoms'])))]
    grava(g,m,P,J,W,px(P),mt)
    # gola: tirinha enrolada na borda do decote
    R=np.linspace(0,2*np.pi,65)[:-1];e=np.sort(np.r_[J[:,[0,1]],J[:,[1,2]],J[:,[2,0]]],1);ue,ct=np.unique(e,axis=0,return_counts=True);bd=np.unique(ue[ct==1])
    bd=bd[(abs(P[bd,0])<.13)&(P[bd,1]>pesc[0]-.12)&(P[bd,1]<pesc[0]+.12)&(abs(gola(P[bd]))<.004)];ang=np.arctan2(P[bd,2]-pesc[1],P[bd,0]);o=np.argsort(ang);bd=bd[o];ang=ang[o]
    C=np.stack([np.interp(R-np.pi,np.r_[ang-2*np.pi,ang,ang+2*np.pi],np.tile(P[bd,k],3)) for k in range(3)],1)
    for _ in range(6): C=(np.roll(C,1,0)+2*C+np.roll(C,-1,0))/4
    near=np.array([bd[np.argmin(((P[bd]-q)**2).sum(1))] for q in C]);cen=C.mean(0);Q=[];JJ=[];K=8
    for i,q in enumerate(C):
        fora=q-cen;fora/=np.linalg.norm(fora);cima=np.array([0,1.,0]);cima=cima-fora*fora@cima;cima/=np.linalg.norm(cima)
        for k in range(K): a=k/K*2*np.pi;Q.append(q+fora*.0042*np.cos(a)-fora*.001+cima*.0085*np.sin(a))
    for i in range(64):
        for k in range(K): a,b,c1,d1=i*K+k,i*K+(k+1)%K,((i+1)%64)*K+k,((i+1)%64)*K+(k+1)%K;JJ+=[[a,b,c1],[b,d1,c1]]
    Q=np.array(Q);JJ=np.array(JJ);n=normais(Q,JJ)
    if ((Q-np.repeat(C,K,0))*n).sum()<0: JJ=JJ[:,::-1]
    # cor da gola vem de um ponto liso da textura
    gx=np.array([X(.45,ax) if c.get('mangas') else X(0.0,ax-.02)])/S;grava(g,m,Q,JJ,np.repeat(W[near],K,0),np.repeat(gx,len(Q),0),mt)
    # ---------- calça ----------
    if not c.get('calca_pronta'):
        cs1,cz=c['cos'],c['canela']
        P,J,W=pano(g,V,L[0],lambda P:(P[:,1]<cs1+.05)&(P[:,1]>cz-.05)&(abs(P[:,0])<.25),lambda P:.0045+.006*np.clip((.45-P[:,1])/.35,0,1),[lambda P:P[:,1]-cs1,lambda P:cz-P[:,1]],5)
        mb=material(g,'Bottoms');ib=g.j['materials'][mb]['pbrMetallicRoughness']['baseColorTexture']['index'];ib=g.j['textures'][ib]['source'];im=tela(c['jeans'])
        Y=lambda x,y:((x+.5)*S*1.0,(1.1-y)/1.1*S);tr=[]
        for s in(1,-1):
            for y,b in((.50,.02),(.47,-.015),(.44,.012)): tr.append(([Y(s*.02,y),Y(s*.06,y+b),Y(s*.10,y)],.8))
            for y,b in((.86,-.03),(.82,-.04)): tr.append(([Y(s*.015,y),Y(s*.05,y+b),Y(s*.12,y+.02)],1.))
            for y in(.17,.145,.12): tr.append(([Y(s*.015,y),Y(s*.05,y-.012),Y(s*.09,y+.004)],.7))
        im=dobras(im,tr,c['jeans_s'],8,7,.7);d=ImageDraw.Draw(im);d.line([Y(-.5,cz+.028),Y(.5,cz+.028)],fill=cs(c['jeans_s']),width=5);d.rectangle([Y(-.5,cz+.026),Y(.5,cz-.05)],fill=cs(c['jeans_c']))
        g.setimg(ib,im);cor_mat(g,mb,'#ffffff','#a9b0dc',_ShadeToony=.9,_ShadeShift=-.12,_OutlineWidth=.09,_OutlineWidthMode=1,_CullMode=0)
        g.j['materials'][mb]['doubleSided']=True
        grava(g,m,P,J,W,np.c_[P[:,0]+.5,(1.1-P[:,1])/1.1],mb)
    else:
        i=g.iname(next(x['name'] for x in g.j['images'] if 'Bottoms' in x['name']));g.setimg(i,tinge(g.img(i),['#24406f','#3f66a3','#5583c2','#86aede'],.75));cor_mat(g,material(g,'Bottoms'),'#ffffff','#a9b0dc',_ShadeToony=.9,_ShadeShift=-.12)
    if c.get('calca_pronta'):
        # cós por baixo da camiseta sai fora: não fura o tecido
        for p in m['primitives']:
            if 'Bottoms' in g.j['materials'][p['material']]['name']: I=g.acc(p['indices']).reshape(-1,3);p['indices']=g.add(I[P0[I][:,:,1].min(1)<barra+.05].reshape(-1),34963)
    # pele escondida pela roupa sai fora
    for p in m['primitives']:
        if 'Body_00' in g.j['materials'][p['material']]['name']:
            I=g.acc(p['indices']).reshape(-1,3);Q=P0[I].mean(1).astype(float)
            some=((abs(Q[:,0])<manga-.05)&(Q[:,1]>barra+.0)&(gola(Q,c['gola']+.022)<0)&(Q[:,1]<pesc[0]+.09))|((Q[:,1]<c['cos'])&(Q[:,1]>c['canela']+.035)&(abs(Q[:,0])<.25))
            p['indices']=g.add(I[~some].reshape(-1),34963)
    # ---------- cores ----------
    for i,x in enumerate(g.j['images']):
        n=x.get('name','')
        if any(k in n for k in('nml','_spe','_out','Matcap')): continue
        if 'Face_00' in n or n.endswith('Face') or 'FaceSkin' in n:
            a=np.asarray(g.img(i)).astype(float);L=a[...,:3].sum(-1)/3;v=(L>150)&(a[...,3]>200);md=np.percentile(a[v][:,:3],70,axis=0);k=np.clip((L-120)/50,0,1)[...,None]*.6;a[...,:3]+=(md-a[...,:3])*k;g.setimg(i,Image.fromarray(a.astype(np.uint8)))
        elif 'EyeHighlight' in n:
            a=np.asarray(g.img(i)).copy();a[...,:3]=255;g.setimg(i,Image.fromarray(a))
        elif 'EyeIris' in n: g.setimg(i,tinge(g.img(i),c['iris'],.8,(4,99)))
        elif 'FaceBrow' in n: g.setimg(i,tinge(g.img(i),[c['cab'][1],c['cab'][2]]))
        elif 'Shoes' in n: g.setimg(i,tinge(g.img(i),['#8f8c9c','#dcd8dc','#f6f3ee','#ffffff'],.55))
        elif 'Body_00' in n:
            a=np.asarray(g.img(i)).copy();l=a[...,:3].max(-1);h=a.shape[0];k=l<95;k[:int(h*.45)]=False;a[k,:3]=np.clip(a[k,:3].astype(int)+185,0,240);g.setimg(i,Image.fromarray(a))
        elif 'Hair' in n: g.setimg(i,tinge(g.img(i),c['cab'],c['gcab'],(1,99.5)))
    for i,x in enumerate(g.j['materials']):
        if 'HAIR' in x['name']: cor_mat(g,i,'#ffffff',c['cab_s'],_ShadeToony=.85,_ShadeShift=-.15,_OutlineWidth=.10,_OutlineWidthMode=1);g.j['extensions']['VRM']['materialProperties'][i]['vectorProperties']['_OutlineColor']=[*(hx(c['cab'][0])/255*.8).tolist(),1]
        if 'SKIN' in x['name']: cor_mat(g,i,'#ffffff','#f0aca4',_ShadeToony=.92,_ShadeShift=-.15)
        if 'FaceBrow' in x['name']: cor_mat(g,i,'#ffffff','#ffffff')
        if 'Shoes' in x['name']: cor_mat(g,i,'#ffffff','#b9b6d4',_ShadeToony=.9)
    olhos(g,*c['olho'],boca=c['boca'],curto=c['curto'],largo=c['largo'],sorri=c['sorri'])
    for x in g.j['nodes']:
        if x.get('name')=='J_Bip_C_Head': x['scale']=[c['cabeca']]*3
    for q in g.j['extensions']['VRM']['materialProperties']:
        if '_RimColor' in q['vectorProperties']: q['vectorProperties']['_RimColor']=[0,0,0,1]
        if '_SphereAdd' in q['textureProperties']: q['textureProperties'].pop('_SphereAdd')
    g.j['extensions']['VRM']['meta'].update(title=c['nome'],version='1.0')
    g.save(saida);print(saida,len(P))

veste('../www/HM.vrm','../www/Ele.vrm',dict(nome='Ele (Pera AI)',pesc=(1.475,.004),gola=.073,ombro=.150,manga=.300,barra=.905,cint=1.13,solto=.018,queda=.10,quadril=.016,by=1.405,cava=.055,ty0=.75,camisa='#b9bec9',camisa_s='#8f96aa',luz_s='#a9abd0',calca_pronta=True,cos=1.02,canela=.03,
  cab=['#24140f','#4a2e25','#6b4636','#b98a6c'],gcab=.8,cab_s='#a58fb4',iris=['#0c1a3c','#1d4f9e','#3f93e8','#c4efff'],olho=(.20,.42,1.603),cabeca=1.09,boca=1.548,curto=.26,largo=.13,sorri=[('MTH_Fun',.75),('BRW_Fun',.5),('BRW_Sorrow',.55),('HA_Hide',1.)]))
veste('../www/SH.vrm','../www/Ela.vrm',dict(nome='Ela (Pera AI)',pesc=(1.362,.010),gola=.066,ombro=.112,manga=.235,barra=.865,cint=1.06,solto=.014,queda=.42,nuca=.045,quadril=.010,lis=45,by=1.300,cava=.048,ty0=.70,camisa='#d9473d',camisa_s='#a82f38',mangas='#33457f',mangas_s='#222d5c',luz_s='#b7a0c8',cos=1.00,canela=.095,
  jeans='#4a6ca6',jeans_s='#33508a',jeans_c='#7d9ccd',cab=['#3a1f17','#6b3d2b','#8e5740','#d6a07a'],gcab=1.3,cab_s='#a98aa8',iris=['#2a0f08','#6e3416','#b8692c','#ffd590'],olho=(.07,.12,1.479),cabeca=1.06,boca=1.425,curto=.18,largo=.07,sorri=[('MTH_Fun',.6),('BRW_Fun',.5),('BRW_Sorrow',.25)]))
