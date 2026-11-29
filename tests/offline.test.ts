import {describe,expect,it} from 'vitest';
import {formatOfflineBytes} from '../src/offline';

describe('offline download size',()=>{
  it('formats bytes as a readable Romanian megabyte estimate',()=>{
    expect(formatOfflineBytes(0)).toBe('0 MB');
    expect(formatOfflineBytes(10*1_048_576)).toBe('10 MB');
  });
});
