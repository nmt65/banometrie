import catalog from './voice-catalog.json';
import {available,type GameState} from './engine';

export type DialoguePlace='home'|'school'|'bank'|'market'|'clothes'|'cinema'|'business';

export type DialogueContext={
  place:DialoguePlace;
  day:number;
  started:boolean;
  taskCompleted:boolean;
  available:number;
  reserve:number;
  entryId?:string;
  hasDeposit?:boolean;
  hasDeferredChoice?:boolean;
  goalReached?:boolean;
};

export type SceneDialogue={
  place:DialoguePlace;
  speaker:string;
  role:string;
  text:string;
  key:string;
  visit:number;
  audioId?:DialoguePlace;
};

export const NPC_CAST:Record<DialoguePlace,{speaker:string;role:string;style:number;shirt:string}>={
  home:{speaker:'Mara',role:'Părintele tău virtual',style:4,shirt:'#d9a368'},
  school:{speaker:'Diana',role:'Profesoara ta',style:0,shirt:'#708c7d'},
  bank:{speaker:'Andrei',role:'Consilier bancar',style:5,shirt:'#4d657e'},
  market:{speaker:'Ioana',role:'Vânzătoare',style:2,shirt:'#d98169'},
  clothes:{speaker:'Alex',role:'Stilist',style:3,shirt:'#8c80b9'},
  cinema:{speaker:'Radu',role:'Casier la cinema',style:1,shirt:'#9b7756'},
  business:{speaker:'Mentorul atelierului',role:'Mentor de antreprenoriat',style:5,shirt:'#5d765e'},
};

const intros=new Map((catalog as Array<{id:string;text:string}>).map(entry=>[entry.id,entry.text]));
const rotations:Record<DialoguePlace,string[]>={
  home:[
    'Cum arată planul de azi? Întâi ce trebuie, apoi ce îți dorești.',
    'O alegere mică azi poate lăsa mai mult loc pentru planul de vineri.',
    'Nu trebuie să cheltuiești tot ce ai disponibil. Și răbdarea este o alegere.',
  ],
  school:[
    'Încearcă ideea de azi. Explicația contează mai mult decât răspunsul din prima.',
    'Compară două variante și spune ce se schimbă în buget după fiecare.',
    'Ziua nouă aduce altă situație. Folosește ce ai observat data trecută.',
  ],
  bank:[
    'Privește separat soldul, rezerva și depozitul. Au roluri diferite.',
    'Înainte de o decizie, verifică suma disponibilă, nu doar soldul total.',
    'Un plan bun spune și când poți folosi banii, nu doar cât ai pus deoparte.',
  ],
  market:[
    'Compară prețul, cantitatea și ce vei folosi cu adevărat.',
    'Un coș potrivit acoperă masa de azi fără să uite de zilele următoare.',
    'Reducerea ajută doar dacă produsul era deja util pentru planul tău.',
  ],
  clothes:[
    'Probează, compară și lasă-ți timp. Nu orice lucru plăcut trebuie cumpărat azi.',
    'Întreabă-te de câte ori vei folosi obiectul, nu doar cât costă.',
    'Dacă încă eziți, lista pentru mai târziu îți păstrează opțiunea fără să cheltuiești.',
  ],
  cinema:[
    'O experiență poate merita banii; compar-o cu planul la care renunți.',
    'Poți alege filmul sau poți păstra banii. Important este să știi de ce.',
    'Distracția intră într-un buget bun atunci când nevoile și rezerva sunt protejate.',
  ],
  business:[
    'Compară încasările cu toate costurile. Diferența este profitul, nu suma vândută.',
    'Un preț bun acoperă costurile și rămâne potrivit pentru clienții tăi.',
    'După fiecare rundă, schimbă o singură decizie și observă ce se întâmplă.',
  ],
};

function contextual(context:DialogueContext):{key:string;text:string}|null{
  const {place,day,taskCompleted,available,reserve}=context;
  if(place==='home'&&!context.started)return {key:'home-before-budget',text:'Bugetul te așteaptă. Îl împărțim împreună între nevoi, rezervă și ce îți dorești.'};
  if(place==='home'&&taskCompleted)return {key:'home-complete',text:'Ai terminat ajutorul de azi. Acum poți continua planul fără să grăbești următoarea alegere.'};
  if(place==='school'&&taskCompleted)return {key:`school-complete-${day}`,text:'Provocarea de azi este gata. Dacă mai exersezi, fă-o pentru idee, nu pentru recompensă.'};
  if(place==='market'&&taskCompleted)return {key:`market-complete-${day}`,text:'Masa de azi este asigurată. Privește ce ai păstrat disponibil pentru restul planului.'};
  if(place==='bank'&&context.hasDeposit)return {key:'bank-deposit',text:'Depozitul este deja deschis. Verifică scadența înainte să hotărăști dacă îl lași sau îl retragi.'};
  if(place==='bank'&&reserve<2000)return {key:'bank-low-reserve',text:'Rezerva este mică acum. Chiar și o sumă modestă poate proteja planul de o surpriză.'};
  if(place==='clothes'&&context.hasDeferredChoice)return {key:'clothes-deferred',text:'Ai lăsat o dorință pentru mai târziu. Vezi dacă încă o vrei după celelalte alegeri de azi.'};
  if(place==='cinema'&&context.goalReached)return {key:'cinema-goal',text:'Ai ajuns la experiența pe care ai planificat-o. Bucură-te de alegere și observă ce te-a ajutat să ajungi aici.'};
  if(place==='business'&&taskCompleted)return {key:`business-complete-${day}`,text:'Runda de azi este încheiată. Compară venitul, costul și profitul înainte să schimbi prețul.'};
  if((place==='clothes'||place==='cinema')&&available<3000)return {key:`${place}-tight-budget`,text:'Bugetul disponibil este strâns. Poți păstra banii azi și reveni fără să pierzi nimic.'};
  if(available<1500)return {key:`${place}-low-available`,text:'Mai ai puțin disponibil după nevoi și rezervă. Compară atent înainte de următoarea cheltuială.'};
  return null;
}

type DialogueSessionOptions={seen?:Set<string>;persistSeen?:(seen:Set<string>)=>void};

export function createDialogueSession(options:DialogueSessionOptions={}){
  const seen=options.seen??new Set<string>();
  const visits=new Map<DialoguePlace,number>();
  const lastKeys=new Map<DialoguePlace,string>();
  const entries=new Map<string,SceneDialogue>();
  const speakScene=(context:DialogueContext):SceneDialogue=>{
    if(context.entryId&&entries.has(context.entryId))return entries.get(context.entryId)!;
    const cast=NPC_CAST[context.place];
    const visit=(visits.get(context.place)??0)+1;
    visits.set(context.place,visit);
    let scene:SceneDialogue;
    if(!seen.has(context.place)){
      seen.add(context.place);options.persistSeen?.(seen);
      scene={place:context.place,speaker:cast.speaker,role:cast.role,text:intros.get(context.place)??rotations[context.place][0],key:`${context.place}-intro`,visit,audioId:context.place};
    }else{
      const specific=contextual(context);
      const index=Math.abs(context.day+visit-2)%rotations[context.place].length;
      const repeatedSpecific=specific&&lastKeys.get(context.place)===specific.key;
      scene={place:context.place,speaker:cast.speaker,role:cast.role,text:specific&&!repeatedSpecific?specific.text:rotations[context.place][index],key:specific&&!repeatedSpecific?specific.key:`${context.place}-revisit-${index}`,visit};
    }
    lastKeys.set(context.place,scene.key);
    if(context.entryId){entries.set(context.entryId,scene);if(entries.size>64)entries.delete(entries.keys().next().value!);}
    return scene;
  };
  return {speakScene};
}

const STORAGE_KEY='pv-npc-intros-v1';
function storedSeen():Set<string>{
  try{return new Set(JSON.parse(sessionStorage.getItem(STORAGE_KEY)||'[]').filter((id:unknown)=>typeof id==='string'&&id in NPC_CAST));}catch{return new Set();}
}
const defaultSession=createDialogueSession({seen:storedSeen(),persistSeen:seen=>{try{sessionStorage.setItem(STORAGE_KEY,JSON.stringify([...seen]));}catch{}}});
export const speakScene=defaultSession.speakScene;

export function dialogueContextFromGame(place:DialoguePlace,game:GameState,entryId?:string):DialogueContext{
  const taskCompleted=place==='home'?game.claimed.includes(`chore:${game.day}`)
    :place==='school'?game.schoolDays.includes(game.day)
    :place==='market'?game.fedDays.includes(game.day)
    :place==='bank'?game.deposit!==null
    :place==='clothes'?game.inventory.some(item=>item==='jacket'||item==='sneakers'||item==='headphones')
    :place==='cinema'?game.inventory.some(item=>item==='cinema'||item==='concert')
    :game.businessRuns.some(run=>run.day===game.day);
  return {
    place,day:game.day,started:game.started,taskCompleted,
    available:available(game),reserve:game.reserve,entryId,
    hasDeposit:game.deposit!==null,
    hasDeferredChoice:game.deferredPurchases.some(choice=>choice.status==='waiting'),
    goalReached:game.inventory.includes('cinema')||game.inventory.includes('concert'),
  };
}
