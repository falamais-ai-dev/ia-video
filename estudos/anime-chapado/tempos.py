# Linha do tempo: a fala manda. [plano, fala, antes, depois, tempo da voz]
import json
L=json.load(open('../voz/letras2.json'))
P=[[1,'f01',.25,.30],[2,'f02',.22,.35],[4,'f03',.25,.40],[14,'f12',.30,.60]]
per={'f03','f05','f07','f12','f15','f16','f23','f25'}
t=0;out=[]
for p in P:
    if p[1]:
        k=1.0
        if p[1]=='f14':k=1.15
        dv=L[p[1]]['dur']/k;d=round((p[2]+dv+p[3])*30)/30;out.append(dict(plano=p[0],ini=round(t,4),dur=d,fala=p[1],em=p[2],vel=k,letras=[[a,round(b/k,3),round(c/k,3)] for a,b,c in L[p[1]]['letras']]))
    else: d=round(p[2]*30)/30;out.append(dict(plano=p[0],ini=round(t,4),dur=d,fala=None))
    t+=d
json.dump(dict(fim=round(t,4),planos=out),open('tempos.json','w'),ensure_ascii=False);print(round(t,2));print([(o['plano'],round(o['ini'],2),round(o['dur'],2)) for o in out])
