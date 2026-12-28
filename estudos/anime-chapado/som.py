# Só voz (velocidade normal), música baixa e três toques de objeto. Sem bocejo, respiração, vento ou coração.
import numpy as np,subprocess,json
SR=48000;J=json.load(open('tempos.json'));FIM=J['fim'];n=int(SR*FIM);t=np.arange(n)/SR
def le(f,af='anull'):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
voz=np.zeros(n);fx=np.zeros(n);A='/mnt/project-files/acervo-sfx/opengameart/'
def poe(b,a,q,v):i=max(0,int(q*SR));a=a[:n-i];b[i:i+len(a)]+=a*v
for p in J['planos']:
    a=le(f"../voz/n_{p['fala']}.wav");w=np.sqrt((a**2)[np.abs(a)>.01].mean());poe(voz,a,p['ini']+p['em'],.13/w)   # ganho fixo por fala: não achata nem corta o fim
    assert p['em']+len(a)/SR<=p['dur']+1e-3
I={p['plano']:p['ini'] for p in J['planos']}
for f,q,v in(('100-cc0-sfx/dishes_01.ogg',.0,.10),('16-button-clicks/buttons_and_clicks_clic01.mp3.flac',I[4]+.15,.12),('air-whoosh/whoosh2.mp3',I[14]-.05,.10)):
    a=le(A+f)[:int(.8*SR)];a[-4800:]*=np.linspace(1,0,4800);poe(fx,a/np.abs(a).max(),q,v)
m=le('/mnt/project-files/som-2.0/musicas/a-aposta.ogg')[:n];e=np.convolve(np.abs(voz),np.ones(9600)/9600,'same');m*=.13/(1+e*12)*np.interp(t,[0,FIM-.7,FIM],[1,1,0])
x=np.repeat((voz+fx+m).astype(np.float32)[:,None],2,1)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000','-t',str(FIM),'-c:a','aac','-b:a','192k','som.m4a'],input=x.tobytes(),check=True)
