import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';

const source=readFileSync(new URL('../scripts/package.mjs',import.meta.url),'utf8');

describe('offline worker packaging',()=>{
  it('keeps optional chunks out of the automatic shell',()=>{
    expect(source).toContain('htmlEntryFiles.has(file)');
    expect(source).not.toContain("/\\.(?:js|css|webmanifest|ico)$/.test(file)");
  });

  it('does not publish a misleading single-file build when chunks are lazy',()=>{
    expect(source).toContain('await rm(new URL(standaloneName,distUrl),{force:true})');
    expect(source).not.toContain('inlineMedia');
  });

  it('supports progress, cancellation and recoverable errors without forced navigation',()=>{
    expect(source).toContain("type==='OFFLINE_CANCEL'");
    expect(source).toContain("'OFFLINE_PROGRESS'");
    expect(source).toContain("'OFFLINE_ERROR'");
    expect(source).toContain("error?.name==='QuotaExceededError'");
    expect(source).not.toContain('client.navigate(');
    expect(source).not.toContain('WARM_OFFLINE');
  });
});
