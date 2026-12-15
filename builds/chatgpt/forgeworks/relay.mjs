// A paper-ticket style exchange for the static build. The check character
// catches typos. The code is public game data, never an authentication token.
const alphabet='23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const relayId=/^[2-9A-HJ-NP-Z]{6}$/;
const limit=32**4-1;
function digits(v,width){
  let out='';
  for(let i=0;i<width;i++){out=alphabet[v%32]+out;v=Math.floor(v/32);}
  return out;
}
function check(s){
  let c=7;
  for(const char of s)c=(c*13+alphabet.indexOf(char))%32;
  return alphabet[c];
}
export function createId(seed){return digits(seed>>>0,6);}
export function readRelay(raw,lap){
  const s={id:'',last:0,route:0,accepted:0,from:{}};
  const valid=v=>Number.isInteger(v)&&v>=1&&v<=limit;
  if(!raw||typeof raw.id!=='string'||!relayId.test(raw.id))return s;
  s.id=raw.id;s.route=raw.route===1?1:0;
  if(valid(raw.last)&&raw.last<=lap)s.last=raw.last;
  if(raw.accepted===lap+1)s.accepted=raw.accepted;
  for(const [id,n] of Object.entries(raw.from||{}).slice(0,64))
    if(relayId.test(id)&&valid(n))s.from[id]=n;
  return s;
}
export function stamp(s){
  if(!s.rel.id||!s.lap||s.lap>limit)return;
  s.rel.last=s.lap;s.rel.route=s.partner;
}
export function ticket(s){
  const {id,last,route}=s.rel;
  if(!id||!last)return '';
  const tail=digits(last,4)+(route?'S':'N');
  return id+'-'+tail+check(id+tail);
}
export function accept(s,value){
  if(!s.rel.id||s.step!==1)return 'Enter a code before picking up the relay.';
  const v=String(value).trim().toUpperCase().replace(/[-\s]/g,'');
  const id=v.slice(0,6),route=v[10];
  if(v.length!==12||!relayId.test(id)||!['N','S'].includes(route)
    ||[...v].some(c=>!alphabet.includes(c))||check(v.slice(0,11))!==v[11])
    return 'Check the code and try again.';
  const lap=[...v.slice(6,10)].reduce((n,c)=>32*n+alphabet.indexOf(c),0);
  if(!lap)return 'A completed shift is required.';
  if(id===s.rel.id)return 'Use another driver’s code.';
  if((s.rel.from[id]||0)>=lap)return 'Already used this or a newer code.';
  if(s.rel.accepted===s.lap+1)return 'One assist per shift. Try again next shift.';
  if(!s.rel.from[id]&&Object.keys(s.rel.from).length>=64)return 'Local crew limit reached (64 drivers).';
  s.rel.from[id]=lap;s.rel.accepted=s.lap+1;
  s.partner=Number(route==='S');s.bank+=12;
  return '';
}
