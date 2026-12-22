/* Leitor de placas. Roda separado da tela para não travar a câmera.
   Modelos: open-image-models (acha a placa) e fast-plate-ocr (lê), de ankandrew, licença MIT. */
const CDN=self.ORT_CDN||'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
importScripts(CDN+'ort.wasm.min.js');
ort.env.wasm.wasmPaths=CDN;ort.env.wasm.numThreads=1;
const junta=async(n,k)=>{const p=await Promise.all([...Array(k)].map(async(_,i)=>{const r=await fetch(n+(i+1)+'.bin');if(!r.ok)throw new Error('Falta '+n);return new Uint8Array(await r.arrayBuffer())})),o=new Uint8Array(p.reduce((a,b)=>a+b.length,0));let j=0;for(const x of p){o.set(x,j);j+=x.length}return o};
const op={executionProviders:['wasm']};
const pronto=Promise.all([junta('det',3).then(b=>ort.InferenceSession.create(b,op)),junta('ler',2).then(b=>ort.InferenceSession.create(b,op))]);
const AB='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_',L=i=>i>9&&i<36,N=i=>i<10,T=i=>i<36,REG=[L,L,L,N,T,N,N];
/* px: RGBA 256x256 -> melhor placa encontrada [x0,y0,x1,y1,confiança] */
const acha=async(s,px)=>{const n=65536,f=new Float32Array(n*3);for(let i=0;i<n;i++){f[i]=px[i*4]/255;f[i+n]=px[i*4+1]/255;f[i+2*n]=px[i*4+2]/255}const r=Object.values(await s.run({[s.inputNames[0]]:new ort.Tensor('float32',f,[1,3,256,256])}))[0].data;let m=null;for(let i=0;i+6<r.length;i+=7)if(!m||r[i+6]>m[4])m=[r[i+1],r[i+2],r[i+3],r[i+4],r[i+6]];return m};
/* lista de recortes RGBA 128x64 -> placa no padrão brasileiro (LLLN?NN) */
const le=async(s,lista)=>{const v={};for(const px of lista){const u=new Uint8Array(128*64*3);for(let i=0,j=0;i<px.length;i+=4){u[j++]=px[i];u[j++]=px[i+1];u[j++]=px[i+2]}const o=(await s.run({[s.inputNames[0]]:new ort.Tensor('uint8',u,[1,64,128,3])})).plate.data;let p='',q=1;for(let k=0;k<7;k++){let b=-1,c=-1;for(let i=0;i<37;i++){const x=REG[k](i)?o[k*37+i]:-1;if(x>c){c=x;b=i}}p+=AB[b];q=Math.min(q,c)}for(let k=7;k<10;k++)q=Math.min(q,o[k*37+36]);v[p]=(v[p]||0)+q/lista.length}return Object.entries(v).sort((a,b)=>b[1]-a[1])[0]};
self.onmessage=async e=>{const {id,det,ler}=e.data;try{const [a,b]=await pronto;self.postMessage({id,r:det?await acha(a,det):ler?await le(b,ler):true})}catch(x){self.postMessage({id,erro:String(x&&x.message||x)})}};
