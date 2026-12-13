import test from 'node:test';
import assert from 'node:assert/strict';
import {safeLink,addFormatMark,rebaseFormatting,formattedSegments,normalizeFormatting} from '../demo/formatting.js';
test('link formatting rejects executable URLs and credentials',()=>{
 for(const url of ['javascript:alert(1)','data:text/html,hi','file:///etc/passwd','https://user:pass@example.test','https://ex\nample.test']) assert.equal(safeLink(url),null,url);
 assert.equal(safeLink(' https://example.test/page?q=%3Cscript%3E '),'https://example.test/page?q=%3Cscript%3E');
});
test('overlapping structured marks preserve all literal text and emoji clusters',()=>{
 const text='<script>नमस्ते 👩🏽‍💻</script>';
 let fmt=addFormatMark(text,{}, {start:0,end:text.length,type:'bold'});
 const start=text.indexOf('👩');
 fmt=addFormatMark(text,fmt,{start:start+1,end:start+2,type:'underline'});
 const segments=formattedSegments(text,fmt);
 assert.equal(segments.map(s=>s.text).join(''),text);
 assert.equal(segments.find(s=>s.marks.some(m=>m.type==='underline')).text,'👩🏽‍💻');
});
test('editing before formatted text shifts offsets and replacing it drops unsafe overlap',()=>{
 const fmt=addFormatMark('hello world',{}, {start:6,end:11,type:'italic'});
 assert.deepEqual(rebaseFormatting('hello world','big hello world',fmt).marks,[{start:10,end:15,type:'italic'}]);
 assert.equal(rebaseFormatting('hello world','hello EARTH',fmt).marks.length,0);
});
test('formatting attributes are restricted to classes and known marks',()=>{
 const fmt=normalizeFormatting({font:'url(https://x.test)',color:'red;background:url(x)',alignment:'evil',indent:1e9,marks:[{start:0,end:1,type:'script'}]});
 assert.equal(fmt.font,'sans');assert.equal(fmt.color,'ink');assert.equal(fmt.alignment,'start');assert.equal(fmt.indent,3);assert.deepEqual(fmt.marks,[]);
});

test('extending an emoji or combining sequence never splits a grapheme in preview',()=>{
 for(const [before,after]of [['👍','👍🏽'],['e','e\u0301'],['👨','👨‍👩‍👧‍👦']]){
  const fmt=addFormatMark(before,{}, {start:0,end:before.length,type:'bold'});
  const next=rebaseFormatting(before,after,fmt);
  const segments=formattedSegments(after,next);
  const edges=new Set([...Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(after),x=>x.index),after.length]);
  assert.equal(segments.map(s=>s.text).join(''),after);
  for(const segment of segments){assert.ok(edges.has(segment.start));assert.ok(edges.has(segment.end));}
 }
});
