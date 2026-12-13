// Structured formatting only. No HTML is accepted, stored, or interpreted.
const MARKS = new Set(['bold', 'italic', 'underline', 'strike', 'link']);
export const DEFAULT_FORMATTING = Object.freeze({marks: [], font: 'sans', size: 'normal', color: 'ink', alignment: 'start', list: 'none', indent: 0});
export function safeLink(input) {
  if (typeof input !== 'string' || /[\u0000-\u001f\u007f]/u.test(input)) return null;
  try {
    const url = new URL(input.trim());
    return ['https:', 'http:'].includes(url.protocol) && url.hostname && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}
export function normalizeFormatting(value = {}) {
  if (!value || typeof value !== "object") value = {};
  return {
    marks: Array.isArray(value.marks) ? value.marks.filter(m => m && MARKS.has(m.type) && Number.isInteger(m.start) && Number.isInteger(m.end) && m.start >= 0 && m.end > m.start && (m.type !== 'link' || safeLink(m.value))).map(m => ({start:m.start,end:m.end,type:m.type,...(m.type === 'link' ? {value:safeLink(m.value)} : {})})) : [],
    font: ['sans','serif','mono'].includes(value.font) ? value.font : 'sans',
    size: ['small','normal','large'].includes(value.size) ? value.size : 'normal',
    color: ['ink','blue','green','red'].includes(value.color) ? value.color : 'ink',
    alignment: ['start','center','end'].includes(value.alignment) ? value.alignment : 'start',
    list: ['none','bullet','number'].includes(value.list) ? value.list : 'none',
    indent: Math.max(0,Math.min(3,Number.isFinite(value.indent) ? Math.floor(value.indent) : 0)),
  };
}
function boundaries(text) {
  if (typeof Intl.Segmenter !== 'function') return [0,text.length];
  return [...Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x => x.index),text.length];
}
export function addFormatMark(text, formatting, {start, end, type, value}) {
  const result = normalizeFormatting(formatting);
  if (!MARKS.has(type) || !Number.isFinite(start) || !Number.isFinite(end) || end <= start || (type === 'link' && !safeLink(value))) return result;
  const points = boundaries(text);
  start = points.filter(p => p <= Math.max(0,start)).at(-1) ?? 0;
  end = points.find(p => p >= Math.min(text.length,end)) ?? text.length;
  if (start === end) return result;
  const exists = result.marks.some(m => m.start === start && m.end === end && m.type === type && (type !== 'link' || m.value === safeLink(value)));
  result.marks = result.marks.filter(m => !(m.start === start && m.end === end && m.type === type));
  if (type === 'link') result.marks = result.marks.filter(m => m.type !== 'link' || m.end <= start || m.start >= end);
  if (!exists) result.marks.push({start,end,type,...(type === 'link' ? {value:safeLink(value)} : {})});
  return result;
}
export function rebaseFormatting(previous, text, formatting) {
  const result = normalizeFormatting(formatting);
  if (previous === text) return result;
  let start=0,oldEnd=previous.length,newEnd=text.length;
  while (start<oldEnd && start<newEnd && previous[start]===text[start]) start++;
  while (oldEnd>start && newEnd>start && previous[oldEnd-1]===text[newEnd-1]) {oldEnd--;newEnd--;}
  const delta=newEnd-oldEnd;
  result.marks=result.marks.flatMap(mark=>{
    if(mark.end<=start) return [mark];
    if(mark.start>=oldEnd) return [{...mark,start:mark.start+delta,end:mark.end+delta}];
    if(mark.start<=start && mark.end>=oldEnd && start===oldEnd) return [{...mark,end:mark.end+delta}];
    return []; // Changed selections lose the overlapping mark, never misapply it to other words.
  });
  const points=boundaries(text);
  result.marks=result.marks.map(mark=>({...mark,start:points.filter(p=>p<=mark.start).at(-1)??0,end:points.find(p=>p>=mark.end)??text.length})).filter(mark=>mark.end>mark.start);
  return result;
}
export function formattedSegments(text, formatting) {
  const {marks} = normalizeFormatting(formatting);
  const edges=boundaries(text);
  const valid=marks.filter(m=>m.end<=text.length).map(m=>({...m,start:edges.filter(p=>p<=m.start).at(-1)??0,end:edges.find(p=>p>=m.end)??text.length}));
  const points=[...new Set([0,text.length,...valid.flatMap(m=>[m.start,m.end])])].sort((a,b)=>a-b);
  return points.slice(0,-1).map((start,i)=>({text:text.slice(start,points[i+1]),start,end:points[i+1],marks:valid.filter(m=>m.start<=start && m.end>=points[i+1])}));
}
