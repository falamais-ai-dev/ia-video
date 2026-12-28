# Mistura: vozes + música com ducking + efeitos sintetizados (bipes, vento, corte). Saída: som.wav
import numpy as np,subprocess,json
SR=48000;FIM=20;n=SR*FIM;t=np.arange(n)/SR;rng=np.random.default_rng(3)
def le(f,af='anull'):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',af,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
voz=np.zeros(n)
for f,q in dict(f1=2.65,f2=6.0,f3=9.75,f4=14.45,f5=17.35).items():
    a=le(f+'.wav','loudnorm=I=-16:TP=-2,aresample=48000');i=int(q*SR);a=a[:n-i];voz[i:i+len(a)]+=a
fx=np.zeros(n)
def bip(q,f,d=.07,v=.16):
    i=int(q*SR);m=int(d*SR);x=np.arange(m)/SR;fx[i:i+m]+=v*np.sin(2*np.pi*f*x)*np.minimum(1,np.minimum(x,d-x)*300)
for k in range(5):bip(.22+.17*k,1500 if k<4 else 1500,.06)
bip(.22+.68+.09,2100,.14,.18)
bip(9.75+3.54,1500,.08,.14);bip(9.75+3.63,1000,.12,.14)
w=np.fft.rfft(rng.standard_normal(n));fr=np.fft.rfftfreq(n,1/SR);vento=np.fft.irfft(w*np.exp(-((np.log(fr+1)-np.log(520))/.8)**2),n);vento/=np.abs(vento).max()
env=np.interp(t,[0,1.9,2.3,3.3,3.8,5.9,6,9.7,11.9,12.25,13.25,13.4,14.3,14.5,17,17.3,20],[.03,.04,.16,.12,.42,.24,.10,.08,.08,.5,.5,.02,.02,.26,.24,.12,.08]);fx+=vento*env*.5*(1+.3*np.sin(t*4.1))
for q in(1.45,2.65,6.0,9.75,14.35,17.1): # passagem de ar no corte
    d=.24;i=int((q-.12)*SR);m=int(d*SR);x=np.arange(m)/m;fx[i:i+m]+=np.diff(rng.standard_normal(m+1))*.05*np.sin(np.pi*x)**2
for q in(9.75+.05,9.75+1.36,9.75+3.56): # pulo da Perita
    m=int(.16*SR);x=np.arange(m)/SR;i=int(q*SR);fx[i:i+m]+=.10*np.sin(2*np.pi*(260*x+1500*x*x))*np.exp(-x*14);i=int((q+.36)*SR);x=np.arange(m)/SR;fx[i:i+m]+=.22*np.sin(2*np.pi*95*x)*np.exp(-x*30)
mus=le('deu-ruim.ogg')[:n];mus=np.pad(mus,(0,n-len(mus)));e=np.convolve(np.abs(voz),np.ones(4800)/4800,'same');g=.20/(1+e*14);mus=mus*g*np.interp(t,[0,.05,19.2,20],[0,1,1,0])
x=(voz+fx+mus).astype(np.float32);x=np.repeat(x[:,None],2,1)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-af','loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,alimiter=limit=0.86:level=0','som.wav'],input=x.tobytes(),check=True)
