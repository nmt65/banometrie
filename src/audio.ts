let context:AudioContext|undefined;
export function chime(enabled:boolean,kind='tap'){
  if(!enabled)return;
  try{context??=new AudioContext();void context.resume();const notes=kind==='reward'?[523.25,659.25,783.99]:[440,554.37];notes.forEach((frequency,i)=>{const osc=context!.createOscillator(),gain=context!.createGain(),time=context!.currentTime+i*.08;osc.type='sine';osc.frequency.value=frequency;gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(.045,time+.01);gain.gain.exponentialRampToValueAtTime(.001,time+.22);osc.connect(gain);gain.connect(context!.destination);osc.start(time);osc.stop(time+.24);});}catch{/* Audio is optional. */}
}
