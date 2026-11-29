export type Preferences={version:1;sound:boolean;carSound:boolean;voices:boolean;reducedMotion:boolean};
const key='pv-preferences-v1';
export function readPreferences(systemReducedMotion:boolean):Preferences{
  const defaults:Preferences={version:1,sound:false,carSound:true,voices:true,reducedMotion:systemReducedMotion};
  try{
    defaults.carSound=localStorage.getItem('pv-car-sound')!=='off';
    defaults.voices=localStorage.getItem('pv-voices')!=='false';
    const saved=JSON.parse(localStorage.getItem(key)||'null');
    if(saved?.version===1)for(const name of ['sound','carSound','voices','reducedMotion'] as const)
      if(typeof saved[name]==='boolean')defaults[name]=saved[name];
  }catch{/* Private mode and corrupt settings use safe defaults. */}
  return defaults;
}
export function savePreferences(value:Preferences):boolean{
  try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}
}
export const reflectionAnswers=['Nu doresc să răspund','Nu încă','O dată','De mai multe ori'] as const;
export type Reflection={answer:string;completedAt:string};
export function readReflection():Reflection|null{
  try{
    const value=JSON.parse(localStorage.getItem('pv-followup')||'null');
    const answer=value?.answers?.[0];
    if(!reflectionAnswers.includes(answer)||typeof value.completedAt!=='string'||!Number.isFinite(Date.parse(value.completedAt)))return null;
    return {answer,completedAt:value.completedAt};
  }catch{return null;}
}
export function saveReflection(answer:string):boolean{
  if(!reflectionAnswers.includes(answer as typeof reflectionAnswers[number]))return false;
  try{localStorage.setItem('pv-followup',JSON.stringify({completedAt:new Date().toISOString(),answers:[answer]}));return true;}
  catch{return false;}
}
