import {voiceButton} from './voices';
import {NPC_CAST,type DialoguePlace,type SceneDialogue} from './dialogues';
const positions:Record<string,[number,number]>={home:[0,0],school:[1,0],bank:[2,0],market:[0,1],clothes:[1,1],cinema:[2,1]};
const escape=(value:string)=>value.replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]!));
export function speakerPrompt(scene:SceneDialogue){return `<div class="voice-prompt"><p class="voice-transcript" id="voice-transcript-${escape(scene.key)}"><strong>${escape(scene.speaker)}:</strong> ${escape(scene.text)}</p></div>`;}
export function speakerScene(input:string|SceneDialogue){
  const place=(typeof input==='string'?input:input.place) as DialoguePlace;
  const person=NPC_CAST[place];if(!person||!positions[place])return '';
  const content=typeof input==='string'?voiceButton(place):speakerPrompt(input);
  return `<section class="speaker-scene" data-dialogue-key="${typeof input==='string'?`${place}-legacy`:escape(input.key)}"><div class="speaker-figure" aria-hidden="true"><div class="npc-front" style="--npc-col:${positions[place][0]};--npc-row:${positions[place][1]}"></div></div><div class="speech-bubble"><strong>${escape(person.speaker)}</strong><small>${escape(person.role)}</small>${content}</div></section>`;
}
export const renderNPCScene=speakerScene;
