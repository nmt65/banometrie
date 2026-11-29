import os,sys,json,base64,wave,urllib.request,urllib.error,subprocess,time
from pathlib import Path
root=Path(__file__).resolve().parents[1]
key=os.environ.get('GEMINI_API_KEY') or sys.stdin.readline().strip()
if not key: raise SystemExit('Missing GEMINI_API_KEY')
items=json.loads((root/'src/voice-catalog.json').read_text(encoding='utf-8-sig'))
if '--first' in sys.argv: items=items[:1]
if '--id' in sys.argv: items=[item for item in items if item['id']==sys.argv[sys.argv.index('--id')+1]]
model=sys.argv[sys.argv.index('--model')+1] if '--model' in sys.argv else 'gemini-2.5-flash-preview-tts'
force='--force' in sys.argv
suffix=sys.argv[sys.argv.index('--suffix')+1] if '--suffix' in sys.argv else ''
if '--ids' in sys.argv: items=[item for item in items if item['id'] in sys.argv[sys.argv.index('--ids')+1].split(',')]
out=root/'public/voices';out.mkdir(exist_ok=True)
tmp=root/'work/voice-wav';tmp.mkdir(parents=True,exist_ok=True)
def generate(item):
 target=out/(item['id']+suffix+'.mp3')
 if target.exists() and not force: return {'id':item['id'],'status':'existing'}
 prompt=item.get('delivery','')+' Vorbește natural în limba română, clar, cald și expresiv, ca un personaj într-un joc educativ. Citește doar replica, fără instrucțiuni: '+item['text']
 body={'contents':[{'parts':[{'text':prompt}]}],'generationConfig':{'responseModalities':['AUDIO'],'speechConfig':{'voiceConfig':{'prebuiltVoiceConfig':{'voiceName':item['voice']}}}}}
 req=urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent',data=json.dumps(body).encode(),headers={'x-goog-api-key':key,'Content-Type':'application/json'})
 try:
  with urllib.request.urlopen(req,timeout=120) as r: data=json.load(r)
  parts=data.get('candidates',[{}])[0].get('content',{}).get('parts',[])
  clip=next(p['inlineData'] for p in parts if 'inlineData' in p)
  raw=base64.b64decode(clip['data']); wav=tmp/(item['id']+'.wav')
  with wave.open(str(wav),'wb') as w:w.setnchannels(1);w.setsampwidth(2);w.setframerate(24000);w.writeframes(raw)
  candidate=tmp/(item['id']+'-candidate.mp3')
  result=subprocess.run(['ffmpeg','-y','-v','error','-i',str(wav),'-af','loudnorm=I=-16:TP=-1.5:LRA=11','-codec:a','libmp3lame','-b:a','96k',str(candidate)],capture_output=True)
  if result.returncode: return {'id':item['id'],'status':'conversion failed'}
  candidate.replace(target)
  return {'id':item['id'],'status':'generated','seconds':round(len(raw)/48000,2),'bytes':target.stat().st_size}
 except urllib.error.HTTPError as e:
  payload=json.loads(e.read()); err=payload.get('error',{})
  return {'id':item['id'],'status':e.code,'reason':err.get('status'),'message':err.get('message','').replace(key,'[redacted]')[:300],'details':err.get('details',[])}
 except Exception as e:return {'id':item['id'],'status':'failed','type':type(e).__name__}
for item in items:
 result=generate(item)
 print(json.dumps(result,ensure_ascii=False),flush=True)
 if result.get('status')==429:
  details=result.get('details',[])
  if 'PerDay' in json.dumps(details): break
  delay=next((int(d.get('retryDelay','60s').rstrip('s')) for d in details if 'retryDelay' in d),60)
  if delay>120: break
  time.sleep(delay+2)
  result=generate(item)
  print(json.dumps(result,ensure_ascii=False),flush=True)
  if result.get('status')==429: break
 if result.get('status')=='generated': time.sleep(23)
available=[p.stem for p in sorted(out.glob('*.mp3')) if p.stat().st_size>1000]
(root/'src/voice-availability.json').write_text(json.dumps(available),encoding='utf-8')
