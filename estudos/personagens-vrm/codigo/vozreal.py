"""Recorta falas reais (mp3 + alignment do ElevenLabs), monta voz.wav e o roteiro voz-real.json para o clipe.js"""
import json,subprocess,sys
A=sys.argv[1].rstrip('/')+'/'
L=[('per',2,'perita1','Dois quartos iguais, trinta graus. Quem gela primeiro? Escolhe um lado!',.45),('ele',0,'ele1','Dezoito! Esse quarto vai gelar rapidinho.',.3),('ela',1,'ela1','E na sua casa, quem é que põe no dezoito? Conta aí!',.3)]
t=0;cenas=[];falas={};F=[];inp=[]
for k,(q,tipo,arq,fr,pre) in enumerate(L):
    d=json.load(open(A+arq+'.alignment.json'));c=d['characters'];i=''.join(c).index(fr);j=i+len(fr);a=d['character_start_times_seconds'][i:j];b=d['character_end_times_seconds'][i:j];off=t+pre-a[0]
    falas[q]=[dict(characters=c[i:j],character_start_times_seconds=[x+off for x in a],character_end_times_seconds=[x+off for x in b])]
    ini=max(0,a[0]-.05);inp+=['-i',A+arq+'.mp3'];F.append(f"[{k}]atrim={ini:.3f}:{b[-1]+.12:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,adelay={round((t+pre-(a[0]-ini))*1000)}:all=1[a{k}]")
    t+=pre+b[-1]-a[0]+(.35 if k<len(L)-1 else .8);t=round(t*30)/30;cenas.append(dict(fim=t,tipo=tipo,q=[q]))
json.dump(dict(cenas=cenas,falas=falas),open('voz-real.json','w'),ensure_ascii=False)
subprocess.run(['ffmpeg','-v','error','-y',*inp,'-filter_complex',';'.join(F)+';[a0][a1][a2]amix=3:normalize=0,loudnorm=I=-14:TP=-1:LRA=11,apad[o]','-map','[o]','-t',f'{t:.3f}','-ar','48000','../voz.wav'],check=True);print(cenas)
