import {describe,expect,it} from 'vitest';
import {applyAction,createGame} from '../src/engine';

type Module = typeof import('../src/dialogues');
const load=async()=>await import('../src/'+'dialogues').catch(()=>null) as Module|null;

describe('dialogurile contextuale ale personajelor',()=>{
  it('păstrează vocea doar pentru introducerea originală, apoi schimbă replicile la revenire',async()=>{
    const module=await load();expect(module,'dialogues module unavailable').not.toBeNull();
    const session=module!.createDialogueSession({seen:new Set()});
    const context={place:'school',day:1,started:true,taskCompleted:false,available:8000,reserve:2000};
    const first=session.speakScene(context);
    const second=session.speakScene(context);
    const third=session.speakScene(context);

    expect(first.audioId).toBe('school');
    expect(first.text).toContain('Aici poți exersa fără teama de a greși');
    expect(second.audioId).toBeUndefined();
    expect(new Set([first.text,second.text,third.text]).size).toBe(3);
  });

  it('reacționează la sarcina terminată și la schimbarea zilei',async()=>{
    const module=await load();expect(module).not.toBeNull();
    const session=module!.createDialogueSession({seen:new Set(['school'])});
    const before=session.speakScene({place:'school',day:2,started:true,taskCompleted:false,available:7000,reserve:2000});
    const complete=session.speakScene({place:'school',day:2,started:true,taskCompleted:true,available:7000,reserve:2000});
    const tomorrow=session.speakScene({place:'school',day:3,started:true,taskCompleted:false,available:7000,reserve:2000});

    expect(complete.text).toMatch(/încheiat|gata|terminat/i);
    expect(complete.text).not.toBe(before.text);
    expect(tomorrow.text).not.toBe(complete.text);
  });

  it('nu repetă consecutiv nici mesajul contextual al unei sarcini deja terminate',async()=>{
    const module=await load();expect(module).not.toBeNull();
    const session=module!.createDialogueSession({seen:new Set(['school'])});
    const context={place:'school',day:4,started:true,taskCompleted:true,available:7000,reserve:2000};
    const visits=[session.speakScene(context),session.speakScene(context),session.speakScene(context),session.speakScene(context)];
    for(let index=1;index<visits.length;index++)expect(visits[index].text).not.toBe(visits[index-1].text);
  });

  it('redă introducerea atelierului o singură dată și apoi variază mentorul',async()=>{
    const module=await load();expect(module).not.toBeNull();
    const session=module!.createDialogueSession({seen:new Set()});
    const context={place:'business',day:2,started:true,taskCompleted:false,available:6000,reserve:2000};
    const first=session.speakScene(context);
    const second=session.speakScene(context);
    expect(first.audioId).toBe('business');
    expect(first.text).toContain('venitul este suma încasată');
    expect(second.audioId).toBeUndefined();
    expect(second.text).not.toBe(first.text);
  });

  it('randă textul contextual fără un control audio fals',async()=>{
    const module=await load();const sceneModule=await import('../src/speaker-scene');
    const scene=module!.createDialogueSession({seen:new Set(['business'])}).speakScene({place:'business',day:2,started:true,taskCompleted:true,available:6000,reserve:2000});
    const html=(sceneModule as typeof sceneModule&{speakerPrompt?:(scene:unknown)=>string}).speakerPrompt?.(scene);
    expect(html).toContain(scene.text);
    expect(html).not.toContain('<button');
  });

  it('semnalează conversațional când banii disponibili sunt puțini',async()=>{
    const module=await load();expect(module).not.toBeNull();
    const session=module!.createDialogueSession({seen:new Set(['clothes'])});
    const comfortable=session.speakScene({place:'clothes',day:3,started:true,taskCompleted:false,available:9000,reserve:2000});
    const tight=session.speakScene({place:'clothes',day:3,started:true,taskCompleted:false,available:1200,reserve:2000});

    expect(tight.text).toMatch(/buget|disponibil|păstr/i);
    expect(tight.text).not.toBe(comfortable.text);
    expect(tight.audioId).toBeUndefined();
  });

  it('nu avansează replica la o simplă rerandare',async()=>{
    const module=await load();expect(module).not.toBeNull();
    const session=module!.createDialogueSession({seen:new Set(['bank'])});
    const context={place:'bank',day:2,started:true,taskCompleted:false,available:5000,reserve:3000,entryId:'bank-visit-2'};
    expect(session.speakScene(context)).toEqual(session.speakScene(context));
  });

  it('construiește contextul direct din progresul real al jocului',async()=>{
    const module=await load();expect(module?.dialogueContextFromGame).toBeTypeOf('function');
    let game=createGame({nickname:'Test',grade:'VII',goal:'concert',skin:'#fff',hair:'#111',shirt:'#333',style:0,accessory:'none'});
    game=applyAction(game,{type:'start'}).state;
    expect(module!.dialogueContextFromGame('school',game).taskCompleted).toBe(false);
    game=applyAction(game,{type:'school',grade:9,subject:'Matematică'}).state;
    expect(module!.dialogueContextFromGame('school',game).taskCompleted).toBe(true);
  });
});
