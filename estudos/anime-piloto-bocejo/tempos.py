# Linha do tempo: a fala manda. [plano, fala, antes, depois, tempo da voz]
import json
L=json.load(open('letras.json'))
P=[[1,'f01',.32,.10],[2,'f02',.10,.08],[3,None,2.25],[4,'f03',.12,.08],[5,'f04',.10,.22],[6,'f05',.08,.06],[7,None,2.55],[8,'f06',.12,.14],[9,'f07',.06,.10],[10,'f08',.10,.26],[11,'f09',.05,.05],[12,'f10',.08,.12],[13,'f11',.72,.18],[14,'f12',.06,.12],[15,'f13',.08,.08],[16,'f14',.08,.10],[17,'f15',.08,.08],[18,'f16',.62,.22],[19,'f17',.08,.14],[20,'f18',.08,.16],[21,None,3.35],[23,'f20',.10,.06],[24,'f21',.78,.12],[25,'f22',.08,.12],[26,'f23',.12,.10],[27,'f24',.12,.14],[28,'f25',.06,.08],[29,'f26',.08,.95]]
per={'f03','f05','f07','f12','f15','f16','f23','f25'}
t=0;out=[]
for p in P:
    if p[1]:
        k=1.17 if p[1] in per else (1.0 if p[1] in('f11','f10','f06') else 1.09)
        if p[1]=='f14':k=1.15
        dv=L[p[1]]['dur']/k;d=round((p[2]+dv+p[3])*30)/30;out.append(dict(plano=p[0],ini=round(t,4),dur=d,fala=p[1],em=p[2],vel=k,letras=[[a,round(b/k,3),round(c/k,3)] for a,b,c in L[p[1]]['letras']]))
    else: d=round(p[2]*30)/30;out.append(dict(plano=p[0],ini=round(t,4),dur=d,fala=None))
    t+=d
json.dump(dict(fim=round(t,4),planos=out),open('tempos.json','w'),ensure_ascii=False);print(round(t,2));print([(o['plano'],round(o['ini'],2),round(o['dur'],2)) for o in out])
