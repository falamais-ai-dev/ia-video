# Mistura do episódio: vozes no tempo de tempos.json + música com ducking + efeitos CC0 + efeitos sintetizados -> som.m4a
import numpy as np,subprocess,json
SR=48000;J=json.load(open('tempos.json'));PL={p['plano']:p for p in J['planos']};FIM=J['fim'];n=int(SR*FIM);t=np.arange(n)/SR;rng=np.random.default_rng(3)
V='../voz/';M='/mnt/project-files/som-2.0/musicas/';A='/mnt/project-files/acervo-sfx/opengameart/'
def le(f,af='anull'):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
voz=np.zeros(n);fx=np.zeros(n);I=lambda k:PL[k]['ini']
def poe(b,a,q,v=1.,pico=False,fim=None):
    a=np.array(a,float)
    if pico:a/=np.abs(a).max()+1e-9
    if fim:a=a[:int(fim*SR)];m=min(len(a),int(.12*SR));a[-m:]*=np.linspace(1,0,m)
    i=int(q*SR);a=a[:max(0,n-i)];b[i:i+len(a)]+=a*v
for p in J['planos']:
    if p['fala']:poe(voz,le(f"{V}c_{p['fala']}.wav",f"atempo={p['vel']},loudnorm=I=-16:TP=-2,aresample=48000"),p['ini']+p['em'])
sil='silenceremove=start_periods=1:start_threshold=-42dB'
# bocejo gravado: caixinha
poe(voz,le(V+'x1a.mp3','atempo=1.25,highpass=f=480,lowpass=f=2900,acrusher=bits=9:mix=.25,loudnorm=I=-19:TP=-4,aresample=48000'),I(7)+.42,1,fim=2.1+1.4)
# o bocejo
poe(voz,le(V+'x2b.mp3',sil+',atempo=1.22,loudnorm=I=-14:TP=-1.5,aresample=48000'),I(21)+.38,1.05,fim=2.9)
b29=I(29)+PL[29]['dur']-.90;poe(voz,le(V+'x3a.mp3',sil+',loudnorm=I=-17:TP=-2,aresample=48000'),b29,.9,fim=.88)
S=lambda f:le(A+f)
d1,d2,d3=[S(f'100-cc0-sfx/dishes_0{k}.ogg') for k in(1,2,3)];wh=S('air-whoosh/whoosh2.mp3');gong=S('100-cc0-sfx/gong_01.ogg');cl=S('16-button-clicks/buttons_and_clicks_clic01.mp3.flac');ag=S('30-cc0-sfx-loops/water_flowing.ogg');sino=S('glass-bell-sounds/hjm-glass_bell_3.mp3')
poe(fx,gong,0,.20,True,2.2);poe(fx,d1,.02,.16,True)
poe(fx,d2,I(11)+.05,.13,True);poe(fx,d3,I(27)+.25,.10,True);poe(fx,d1,I(21)+2.0,.12,True)
poe(fx,cl,I(7)+.36,.5,True,.3);poe(fx,sino,I(24)+1.55,.16,True,1.4);poe(fx,sino,I(16)+.1,.05,True,1.2)
for k,v in((4,.10),(14,.16),(17,.10),(19,.10),(23,.16),(25,.10),(26,.09)):poe(fx,wh,I(k)-.10,v,True,.7)
a=np.tile(ag/np.abs(ag).max(),12)[:int((I(29)-I(27))*SR)];a*=np.minimum(1,np.minimum(np.arange(len(a)),np.arange(len(a))[::-1])/(.15*SR));poe(fx,a,I(27),.07)
def tom(q,f0,f1,d,v,dec=0,onda=np.sin):
    m=int(d*SR);x=np.arange(m)/SR;f=f0+(f1-f0)*x/d;poe(fx,onda(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*dec)*np.minimum(1,np.minimum(x,d-x)*200),q,v)
# degraus do zoom, batida grave, lupa, sobrancelha, bolhas
for u in(.94,1.22,1.50):tom(I(24)+u,120,60,.22,.42,12)
tom(I(8),90,45,.5,.5,7);tom(I(4)+2.1,500,1500,.16,.07);tom(I(12)+.1,700,1100,.12,.06)
for k in range(11):tom(I(27)+.2+k*.36+rng.random()*.1,500+rng.random()*500,1100+rng.random()*700,.06,.045)
# coração na tensão
for q in np.arange(I(18)+.62,I(19),.62):tom(q,70,42,.18,.55,14);tom(q+.17,62,40,.16,.40,14)
for q in np.arange(I(15),I(15)+2,.5):tom(q,70,42,.18,.40,14);tom(q+.15,62,40,.16,.28,14)
# vento e rebobinar
w=np.fft.rfft(rng.standard_normal(n));fr=np.fft.rfftfreq(n,1/SR);ve=np.fft.irfft(w*np.exp(-((np.log(fr+1)-np.log(480))/.8)**2),n);ve/=np.abs(ve).max()
pt=[(0,.10),(I(2),.10),(I(3)+.1,.12),(I(3)+1.2,.40),(I(3)+1.7,.10),(I(6),.06),(I(17)-.05,.09),(I(17),.0),(I(19)-.02,.0),(I(19),.12),(I(20)+.2,.12),(I(20)+.8,.42),(I(21),.16),(I(21)+1.5,.30),(I(21)+2.3,.65),(I(21)+3,.12),(I(23),.05),(FIM,.05)];fx+=ve*np.interp(t,*zip(*pt))*.5*(1+.3*np.sin(t*4.1))
m=int(.72*SR);x=np.arange(m)/SR;r=rng.standard_normal(m)*.04+.10*np.sin(2*np.pi*np.cumsum(500+1500*x+300*np.sin(x*90))/SR);poe(fx,r*np.minimum(1,(x[-1]-x)*40)*np.minimum(1,x*40),I(24),.8)
mus=le(M+'a-aposta.ogg');mus=np.tile(mus,int(np.ceil(n/len(mus))))[:n]
e=np.convolve(np.abs(voz),np.ones(4800)/4800,'same')
pm=[(0,1),(I(6)-.05,1),(I(6),.35),(I(9)-.02,.35),(I(9),1),(I(13)-.02,1),(I(13),0),(I(13)+.70,0),(I(13)+.75,.8),(I(15),.7),(I(16),1),(I(17)-.02,1),(I(17)+.1,.4),(I(18)-.03,.4),(I(18),0),(I(19)-.02,0),(I(19),.6),(I(20),1),(I(21)-.02,1),(I(21)+.05,.15),(I(21)+3.2,.15),(I(23),.9),(I(24)-.02,.9),(I(24),0),(I(24)+.75,.2),(I(24)+1.5,1),(b29,1),(FIM-.1,.5),(FIM,.0)]
mus*=.22/(1+e*13)*np.interp(t,*zip(*pm))
# silêncio total antes da frase do olho
q=I(18);z=np.interp(t,[q-.01,q,q+.58,q+.6],[1,0,0,1],left=1,right=1);fx*=z;mus*=z
x=(voz+fx+mus).astype(np.float32);x=np.repeat(x[:,None],2,1)
af='loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,alimiter=limit=0.84:level=0'
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af',af,'-t',str(FIM),'-c:a','aac','-b:a','192k','som.m4a'],input=x.tobytes(),check=True)
