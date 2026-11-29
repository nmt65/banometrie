import {beforeEach, expect, it, vi} from 'vitest';
import {readPreferences, savePreferences, readReflection, saveReflection} from '../src/preferences';

beforeEach(()=>{
  const data=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(key:string)=>data.get(key)??null,setItem:(key:string,value:string)=>data.set(key,value)});
});
it('keeps explicit false values and uses system motion only without a saved choice',()=>{
  expect(readPreferences(true).reducedMotion).toBe(true);
  expect(savePreferences({version:1,sound:true,carSound:false,voices:false,reducedMotion:false})).toBe(true);
  expect(readPreferences(true)).toEqual({version:1,sound:true,carSound:false,voices:false,reducedMotion:false});
});
it('migrates existing car and narration preferences without discarding explicit choices',()=>{
  localStorage.setItem('pv-car-sound','off');localStorage.setItem('pv-voices','false');
  expect(readPreferences(false)).toMatchObject({carSound:false,voices:false,sound:false});
});
it('restores only validated reflection answers and preserves a selected answer across reads',()=>{
  expect(readReflection()).toBeNull();
  expect(saveReflection('De mai multe ori')).toBe(true);
  expect(readReflection()?.answer).toBe('De mai multe ori');
  expect(saveReflection('<script>')).toBe(false);
  expect(readReflection()?.answer).toBe('De mai multe ori');
});
