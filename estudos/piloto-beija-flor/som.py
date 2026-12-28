# Vozes em velocidade natural, inteiras; música CC0 baixa; efeitos de objeto. Nenhum som de boca, respiração ou batida de coração.
import numpy as np,subprocess,json
SR=48000;J=json.load(open('tempos.json'));FIM=J['fim'];n=int(SR*FIM);t=np.arange(n)/SR;FA=J['falas'];I={p['plano']:p['ini'] for p in J['planos']};rng=np.random.default_rng(5)
A='/mnt/project-files/acervo-sfx/opengameart/';CZ=A+'cozy-sfx-sampler--e2-80-94-60-cute-sound/cozy-sfx-sampler_';M='/mnt/project-files/som-2.0/musicas/'
def le(f,af='anull'):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
def q(id,s):
    f=FA[id];i=''.join(l[0] for l in f['letras']).lower().find(s);assert i>=0,(id,s);return f['letras'][i][1]
voz=np.zeros(n);fx=np.zeros(n);ocup=0
def poe(b,a,x,v,fim=None):
    a=np.array(a,float)
    if fim:a=a[:int(fim*SR)];m=min(len(a),int(.1*SR));a[-m:]*=np.linspace(1,0,m)
    i=max(0,int(x*SR));a=a[:n-i];b[i:i+len(a)]+=a*v
for id,f in FA.items():
    a=le(id+'.wav','highpass=f=70');w=np.sqrt((a**2)[np.abs(a)>.01].mean());assert f['em']>=ocup-1e-6,id;poe(voz,a,f['em'],.13/w);ocup=f['em']+len(a)/SR
ef=lambda f,x,v,fim=1.2,af='anull':(lambda a:poe(fx,a/np.abs(a).max(),x,v,fim))(le(f,af))
pop=A+'bubbles-pop/pop.ogg';wh=A+'air-whoosh/whoosh2.mp3';cl=A+'7-mechanical-clicks-and-buzzes/mechanical_mechanical_button-01.mp3'
ef(CZ+'retro_jump-1.mp3',.05,.07,.6);ef(wh,q('b02','fantasia')+.42,.16,.7);ef(A+'100-cc0-sfx/gong_01.ogg',I[2]+.02,.07,1.0);ef(wh,FA['b04']['em']-.3,.08,.6);ef(wh,I[4]-.05,.08,.6)
ef(CZ+'jingles_item-get-warm.mp3',q('b07','mil')+.15,.08,1.2);ef(CZ+'cafe_door-bell.mp3',I[5],.09,1.2)
for k in range(7):ef(pop,I[5]+.3+k*.26,.06,.3)
ef(cl,q('b10','anoitece')+.10,.22,.4);ef(A+'100-cc0-sfx/dishes_01.ogg' ,FA['b11']['em']-.5,.0,.3)
ef(wh,q('b11','volta')-.08,.09,.6);ef(cl,q('b13','economia')+.03,.25,.5);ef(CZ+'jingles_game-over-warm.mp3',q('b13','economia')+.55,.05,1.3)
for k in(0,.16):ef(CZ+'space_computer-beeps.mp3',I[9]+.05+k,.05,.14)
ef(pop,q('b15','cinco')-.08,.10,.3);ef(CZ+'jingles_day-start-warm.mp3',q('b17','esquentar')+.5,.07,1.8);ef(CZ+'retro_power-up.mp3',I[11]-.02,.07,.8);ef(wh,q('b20','economizando')+.05,.10,.7);ef(pop,FA['b21']['fim']-.68,.14,.3)
# pandeiro: platinelas a 20 por segundo
def plat(x,d,taxa,v):
    m=int(.05*SR);r=np.diff(rng.standard_normal(m+1));e=np.exp(-np.arange(m)/SR*70)
    for k in range(int(d*taxa)):poe(fx,r*e*(np.sin(2*np.pi*6300*np.arange(m)/SR)+1),x+k/taxa,v)
plat(q('b05','vinte'),.8,8,.018);plat(FA['b06']['em']-.1,I[4]-FA['b06']['em']+.05,20,.022)
# papelão tremendo: estalos secos
def bate(x,d,taxa,v):
    m=int(.02*SR);
    for k in range(int(d*taxa)):poe(fx,rng.standard_normal(m)*np.exp(-np.arange(m)/SR*260),x+k/taxa,v)
bate(q('b17','treme')+.1,q('b17','dez')-q('b17','treme'),13,.05)
m1=le(M+'caso-da-perita.mp3');m1=np.tile(m1,int(np.ceil(n/len(m1))))[:n];m1/=np.sqrt((m1**2).mean())
e=np.convolve(np.abs(voz),np.ones(9600)/9600,'same');b12=I[12];pm=[(0,1),(q('b10','anoitece')+.1,1),(q('b10','anoitece')+.15,.25),(I[7],.6),(q('b13','economia'),.8),(q('b13','economia')+.1,.35),(I[11]-.05,.45),(I[11],1.1),(FIM-.6,1.1),(FIM,.2)]
m1*=.05/(1+e*14)*np.interp(t,*zip(*pm))
x=np.repeat((voz+fx+m1).astype(np.float32)[:,None],2,1)
def lm(af,extra):return subprocess.run(['ffmpeg','-hide_banner','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af',af,*extra],input=x.tobytes(),capture_output=True,check=True).stderr.decode()
s=lm('loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json',['-f','null','-']);d=json.loads(s[s.rindex('{'):s.rindex('}')+1]);g=-14-float(d['input_i'])
lm(f'volume={g}dB,alimiter=limit=.82:level=0:attack=3:release=60',['-t',str(FIM),'-c:a','aac','-b:a','192k','som.m4a']);print('ganho',round(g,1))
