# Corta cada fala no silêncio real antes e depois dela. Nunca usa margem fixa: a margem fixa trazia o começo da fala vizinha.
import json,subprocess,numpy as np
SR=48000;H=480
def le(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
out={}
for q in('Ele','Ela','Perita','f21'):
    J=json.load(open(q+'.json'));A=J['al'];ch,cs,ce=A['characters'],A['character_start_times_seconds'],A['character_end_times_seconds'];a=le(q+'.mp3');tx=''.join(ch);p=0
    r=20*np.log10(np.sqrt((a[:len(a)//H*H].reshape(-1,H)**2).mean(1))+1e-6);mudo=r<-45
    faixa=[]
    for id,t in J['ids']:
        i=tx.index(t,p);p=i+len(t);j=i+(t.index(']')+1 if t[0]=='[' else 0)
        while ch[j]==' ':j+=1
        faixa.append((id,j,p))
    # divisa entre falas vizinhas = meio do trecho mudo mais longo entre elas
    div=[0.]
    for (_,_,pa),(_,jb,_) in zip(faixa,faixa[1:]):
        lo=int((ce[pa-1]-.35)*100);hi=int((cs[jb]+.15)*100);best=(0,lo)
        k=lo
        while k<hi:
            if mudo[k]:
                m=k
                while m<len(mudo) and m<hi and mudo[m]:m+=1
                best=max(best,(m-k,k+(m-k)/2));k=m
            else:k+=1
        assert best[0]>=3,('sem silencio',q,_);div.append(best[1]/100)
    div.append(len(a)/SR)
    for (id,j,pf),s,e in zip(faixa,div,div[1:]):
        if id=='f21' and q=='Ele':continue
        idx=[k for k in range(int(s*100),min(len(mudo),int(e*100))) if not mudo[k]];s=max(s,idx[0]/100-.05);e=min(e,idx[-1]/100+.09)
        b=a[int(s*SR):int(e*SR)].copy();f=int(.008*SR);b[:f]*=np.linspace(0,1,f);b[-f:]*=np.linspace(1,0,f)
        subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','n_'+id+'.wav'],input=b.tobytes(),check=True)
        out[id]=dict(dur=round(len(b)/SR,3),letras=[[ch[k],round(cs[k]-s,3),round(ce[k]-s,3)] for k in range(j,pf)])
        print(id,out[id]['dur'],'borda',round(20*np.log10(np.sqrt((b[:960]**2).mean())+1e-6)),round(20*np.log10(np.sqrt((b[-1440:]**2).mean())+1e-6)))
json.dump(out,open('letras2.json','w'),ensure_ascii=False)
