# linha do tempo: [plano, [falas], antes, depois]. Pausa entre falas .34; pausas de piada em EXTRA
import json
L=json.load(open('letras.json'));P=[[1,['b01','b02'],.08,.4],[2,['b03','b04'],.32,.35],[3,['b05','b06'],.15,.35],[4,['b07'],.15,.4],[5,['b08','b09'],.2,.35],[6,['b10','b11'],.25,.4],[7,['b12'],.15,.4],[8,['b13'],.15,.35],[9,['b14','b15'],.25,.35],[10,['b16','b17'],.15,.4],[11,['b18'],.12,.35],[12,['b19','b20'],.15,.45],[13,['b21'],.12,.95]]
EX={'b04':.55,'b11':.62};q={x['id']:x['quem'] for x in json.load(open('falas.json'))};t=0;PL=[];F={}
for n,ids,a,d in P:
    i=t;t+=a
    for k,f in enumerate(ids):
        if k:t+=EX.get(f,.30)
        F[f]=dict(quem=q[f],em=round(t,4),fim=round(t+L[f]['dur'],4),letras=[[c,round(t+x,3),round(t+y,3)] for c,x,y in L[f]['letras']]);t+=L[f]['dur']
    t=round((t+d)*30)/30;PL.append(dict(plano=n,ini=round(i,4),dur=round(t-i,4)))
json.dump(dict(fim=round(t,4),planos=PL,falas=F),open('tempos.json','w'),ensure_ascii=False);print(round(t,2),[(p['plano'],round(p['ini'],1),round(p['dur'],1)) for p in PL])
