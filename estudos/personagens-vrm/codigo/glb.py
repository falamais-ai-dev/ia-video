import json,struct,io,numpy as np
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
    def __init__(s,f):
        b=open(f,'rb').read();l=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+l]);s.b=b[28+l:]
        s.vb=[bytes(s.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]) for v in s.j['bufferViews']]
    def acc(s,i):
        a=s.j['accessors'][i];n=NC[a['type']];t=np.dtype(CT[a['componentType']]);v=s.j['bufferViews'][a['bufferView']];st=v.get('byteStride',0)
        o=a.get('byteOffset',0);raw=s.vb[a['bufferView']]
        if st and st!=t.itemsize*n: r=np.stack([np.frombuffer(raw,t,n,o+k*st) for k in range(a['count'])])
        else: r=np.frombuffer(raw,t,a['count']*n,o).reshape(-1,n)
        return r.copy()
    def add(s,arr,target=None,mm=False):
        arr=np.ascontiguousarray(arr);arr=arr.reshape(len(arr),-1);ct={v:k for k,v in CT.items()}[arr.dtype.type]
        s.vb.append(arr.tobytes());v={'buffer':0,'byteLength':0}
        if target: v['target']=target
        s.j['bufferViews'].append(v);a={'bufferView':len(s.vb)-1,'byteOffset':0,'componentType':ct,'count':len(arr),'type':{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[arr.shape[1]]}
        if mm:a['min']=arr.min(0).tolist();a['max']=arr.max(0).tolist()
        s.j['accessors'].append(a);return len(s.j['accessors'])-1
    def img(s,i): return Image.open(io.BytesIO(s.vb[s.j['images'][i]['bufferView']])).convert('RGBA')
    def setimg(s,i,im):
        o=io.BytesIO();im.save(o,'PNG');s.vb[s.j['images'][i]['bufferView']]=o.getvalue();s.j['images'][i]['mimeType']='image/png'
    def iname(s,n): return next(i for i,x in enumerate(s.j['images']) if x.get('name')==n)
    def save(s,f):
        out=bytearray()
        for v,b in zip(s.j['bufferViews'],s.vb):
            while len(out)%4: out.append(0)
            v['byteOffset']=len(out);v['byteLength']=len(b);out+=b
        while len(out)%4: out.append(0)
        s.j['buffers']=[{'byteLength':len(out)}];h=json.dumps(s.j,ensure_ascii=False,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
        open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(h)+len(out))+struct.pack('<I4s',len(h),b'JSON')+h+struct.pack('<I4s',len(out),b'BIN\0')+out)
