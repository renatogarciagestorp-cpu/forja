/* Forja — demonstrações animadas dos exercícios.
   Um boneco 2D com cinemática inversa: cada exercício define poses-chave (quadril, inclinação do
   tronco, alvo das mãos e dos pés) e o motor interpola entre elas. Vista lateral ('s') ou frontal ('f'). */
window.Demo = (() => {
'use strict';
const G = 150, L = {t:46,ua:27,fa:25,th:36,sh:35,nk:8,hr:9};
const rad = a => a*Math.PI/180;
const cl = (x,a,b) => Math.max(a,Math.min(b,x));

/* ---------- archetype builders ---------- */
const ST = {h:[96,79],t:4,fn:[98,G],ff:[92,G]};                 // em pé
const P = (o) => Object.assign({}, ST, o);
const sq = (ha, hb, props, extra={}) => ({v:'s',hl:['legs'],props,f:[P({hn:ha,d:900}),P({h:[74,112],t:38,hn:hb||ha,d:1300,...extra})]});
const hinge = (ha, hb, props) => ({v:'s',hl:['legs'],props,f:[P({hn:ha||{h:[6,8]},d:1000}),P({h:[82,84],t:72,hn:hb||{s:[2,48]},d:1400})]});
const lying = {h:[84,108],t:90,fn:[70,G],ff:[66,G],kb:'u'};
const bench = (ha,hb,props,eb='d') => ({v:'s',hl:['arms','torso'],props:[{p:'bench',x:44,y:113,w:110},...props],f:[Object.assign({},lying,{hn:ha,eb,d:900}),Object.assign({},lying,{hn:hb,eb,d:1400})]});
const stand2 = (ha,hb,props,o={}) => ({v:'s',hl:o.hl||['arms'],props,f:[P({hn:ha,eb:o.eb||'d',t:o.t??4,d:o.d1||900}),P({hn:hb,eb:o.eb||'d',t:o.t??4,d:o.d2||1300})]});
const front = (fa, fb, props, o={}) => {const up=!(o.base&&o.base.h),dy=up?-16:0;const sh=f=>{const r=Object.assign({},f);for(const k of['hr','hl'])if(Array.isArray(r[k]))r[k]=[r[k][0],r[k][1]+dy];return r};
 props=props.map(p=>p.p==='cable2'&&p.y<100?Object.assign({},p,{y:p.y+dy}):p.p==='cable'&&p.from[1]<100?Object.assign({},p,{from:[p.from[0],p.from[1]+dy]}):p);
 return {v:'f',hl:o.hl||['arms'],props,f:[Object.assign({h:[100,up?80:96],eb:o.eb||'o',d:o.d1||900},o.base,sh(fa)),Object.assign({h:[100,up?80:96],eb:o.eb||'o',d:o.d2||1300},o.base,sh(fb))]}};
const seatRow = (props, o={}) => ({v:'s',hl:['arms','torso'],props,f:[{h:o.h||[70,112],t:o.ta??2,fn:o.fn||[124,126],ff:o.fn||[120,126],kb:'u',hn:{s:[46,6]},eb:'b',d:900},{h:o.h||[70,112],t:o.tb??-4,fn:o.fn||[124,126],ff:o.fn||[120,126],kb:'u',hn:{s:[6,16]},eb:'b',d:1300}]});
const PU = {h:[98,120],t:66,hn:[142,G],hf:[138,G],fn:[30,G],ff:[26,G],fa:-70,eb:'u',kb:'f'};
const PD = {h:[100,137],t:79,hn:[142,G],hf:[138,G],fn:[30,G],ff:[26,G],fa:-70,eb:'u',kb:'f'};
const plank = {h:[96,127],t:80,hn:[164,G],hf:[160,G],fn:[30,G],ff:[26,G],fa:-70,eb:'d',kb:'f'};
const ly = (o) => Object.assign({h:[100,144],t:-90,fn:{h:[34,-34]},ff:{h:[30,-32]},kb:'u',hn:{h:[-8,4]},eb:'u'},o);
const gait = (run, props, inc=0) => {
 const t = run?12:5+inc, up=run?72:78, sw=run?[{s:[18,24]},{s:[-14,30]}]:[{s:[12,46]},{s:[-10,46]}];
 const lift=run?124:140;
 return {v:'s',hl:['legs'],props,loop:1,f:[
  {h:[96,up+2],t,fn:[122,G],ff:[70,G],hn:sw[1],hf:sw[0],eb:run?'b':'d',d:run?220:420},
  {h:[96,up],t,fn:[98,G],ff:[100,lift],hn:{s:[2,run?28:46]},hf:{s:[2,run?28:46]},eb:run?'b':'d',d:run?220:420},
  {h:[96,up+2],t,fn:[70,G],ff:[122,G],hn:sw[0],hf:sw[1],eb:run?'b':'d',d:run?220:420},
  {h:[96,up],t,fn:[100,lift],ff:[98,G],hn:{s:[2,run?28:46]},hf:{s:[2,run?28:46]},eb:run?'b':'d',d:run?220:420}]};
};
const bike = (fast) => { const C=[104,128],r=13,fr=[]; for(let i=0;i<4;i++){const a=i*Math.PI/2;fr.push({h:[82,96],t:32,hn:[140,88],hf:[136,88],eb:'b',kb:'f',fn:[C[0]+r*Math.cos(a),C[1]+r*Math.sin(a)],ff:[C[0]-r*Math.cos(a),C[1]-r*Math.sin(a)],d:fast?150:300})} return {v:'s',hl:['legs'],loop:1,props:[{p:'bike',c:C}],f:fr}; };
const erg = (fast) => ({v:'s',hl:['legs','arms','torso'],props:[{p:'erg'}],f:[
 {h:[86,138],t:28,fn:[142,136],ff:[138,136],kb:'u',hn:{s:[42,12]},eb:'b',fa:40,d:fast?380:600},
 {h:[58,138],t:-22,fn:[142,136],ff:[138,136],kb:'u',hn:{s:[10,18]},eb:'b',fa:40,d:fast?600:1000}]});

const D = {
 supino_halter: bench({s:[0,-50]},{s:[3,-2]},[{p:'db',at:'hn'}]),
 supino_barra: bench({s:[0,-50]},{s:[3,-2]},[{p:'bar',at:'hn'}]),
 supino_smith: bench({s:[0,-50]},{s:[3,-2]},[{p:'rails',x:[118,142]},{p:'bar',at:'hn'}]),
 supino_chao: {v:'s',hl:['arms','torso'],props:[{p:'mat'},{p:'plate',at:'hn'}],f:[{h:[84,140],t:90,fn:[66,G],ff:[62,G],kb:'u',hn:{s:[0,-50]},eb:'d',d:900},{h:[84,140],t:90,fn:[66,G],ff:[62,G],kb:'u',hn:{s:[-14,-12]},eb:'d',d:1400}]},
 crucifixo_halter: bench({s:[0,-50]},{s:[-10,-2]},[{p:'db',at:'hn'}]),
 flexao: {v:'s',hl:['arms','torso'],f:[Object.assign({},PU,{d:900}),Object.assign({},PD,{d:1300})]},
 flexao_decl: {v:'s',hl:['arms','torso'],props:[{p:'bench',x:10,y:120,w:40}],f:[Object.assign({},PU,{h:[101,106],t:81,fn:[30,118],ff:[26,118],fa:-60,hn:[148,G],hf:[144,G],d:900}),Object.assign({},PU,{h:[102,123],t:94,fn:[30,118],ff:[26,118],fa:-60,hn:[148,G],hf:[144,G],d:1300})]},
 crucifixo: front({hr:[152,46]},{hr:[108,64]},[{p:'cable2',y:30}],{hl:['arms','torso'],eb:'d'}),
 crossover: front({hr:[146,112]},{hr:[110,42]},[{p:'cable2',y:140}],{hl:['arms','torso'],eb:'d'}),
 peckdeck: front({hr:[150,44],eb:'d'},{hr:[110,44],eb:'d'},[{p:'seatF'},{p:'peck'}],{base:{h:[100,112],fr:[118,G],kb:'o'},hl:['arms','torso']}),
 remada_maq: seatRow([{p:'seat',x:48,y:117,w:36},{p:'column',x:172},{p:'pad',at:[108,74],r:7},{p:'handle',x:172}]),
 remada_baixa: seatRow([{p:'cable',from:[190,132]}],{h:[58,128],ta:24,tb:-6,fn:[132,138]}),
 remada_anilha: {v:'s',hl:['arms','torso'],props:[{p:'plate',at:'hn'}],f:[P({h:[84,86],t:55,hn:{s:[0,48]},eb:'u',d:900}),P({h:[84,86],t:55,hn:{s:[-4,22]},eb:'u',d:1300})]},
 remada_barra: {v:'s',hl:['arms','torso'],props:[{p:'bar',at:'hn'}],f:[P({h:[84,86],t:55,hn:{s:[0,48]},eb:'u',d:900}),P({h:[84,86],t:55,hn:{s:[-4,22]},eb:'u',d:1300})]},
 remada_unil: {v:'s',hl:['arms','torso'],props:[{p:'bench',x:120,y:114,w:50},{p:'plate',at:'hn'}],f:[P({h:[84,86],t:70,hf:[150,113],hn:{s:[0,48]},eb:'u',d:900}),P({h:[84,86],t:70,hf:[150,113],hn:{s:[-8,20]},eb:'u',d:1300})]},
 remada_halter: {v:'s',hl:['arms','torso'],props:[{p:'bench',x:120,y:114,w:50},{p:'db',at:'hn'}],f:[P({h:[84,86],t:70,hf:[150,113],hn:{s:[0,48]},eb:'u',d:900}),P({h:[84,86],t:70,hf:[150,113],hn:{s:[-8,20]},eb:'u',d:1300})]},
 puxada: front({hr:[132,8]},{hr:[126,54]},[{p:'seatF'},{p:'pulldown'}],{base:{h:[100,112],fr:[120,G],kb:'o'},hl:['arms','torso']}),
 puxada_polia: front({hr:[130,10]},{hr:[124,56]},[{p:'pulldown'}],{base:{h:[100,116],fr:[114,G],kb:'o'},hl:['arms','torso']}),
 barra_fixa: {v:'f',hl:['arms','torso'],props:[{p:'pullbar',y:14}],f:[{h:[100,124],hr:[128,14],fr:{h:[6,70]},eb:'d',kb:'o',d:1000},{h:[100,94],hr:[128,14],fr:{h:[6,66]},eb:'d',kb:'o',d:1500}]},
 face_pull: stand2({s:[46,-4]},{s:[4,-12]},[{p:'cable',from:[190,34]}],{eb:'u',hl:['arms']}),
 desenv: front({hr:[107,60],eb:'o'},{hr:[104,6],eb:'o'},[{p:'plateF',at:'hc'}]),
 desenv_halter: front({hr:[126,46]},{hr:[118,4]},[{p:'dbF'}]),
 elev_lat: front({hr:[116,98]},{hr:[150,54]},[{p:'plateF',at:'hr',r:8},{p:'plateF',at:'hl',r:8}]),
 elev_lat_halter: front({hr:[116,98]},{hr:[150,54]},[{p:'dbF'}]),
 elev_lat_polia: front({hr:[112,102],hl:[84,98]},{hr:[150,54],hl:[84,98]},[{p:'cable',from:[30,146],to:'hr'}]),
 triceps_polia: stand2({s:[18,10]},{s:[10,50]},[{p:'cable',from:[140,6]}],{t:10}),
 triceps_frances: stand2({s:[2,-50]},{s:[-14,-12]},[{p:'plate',at:'hn'}],{eb:'u'}),
 triceps_halter: stand2({s:[2,-50]},{s:[-14,-12]},[{p:'db',at:'hn'}],{eb:'u'}),
 mergulho: {v:'s',hl:['arms'],props:[{p:'bench',x:34,y:110,w:44}],f:[{h:[80,112],t:-4,hn:[70,110],hf:[66,110],eb:'b',fn:[140,G],ff:[136,G],kb:'u',d:900},{h:[82,134],t:-4,hn:[70,110],hf:[66,110],eb:'b',fn:[140,G],ff:[136,G],kb:'u',d:1300}]},
 rosca_anilha: stand2({s:[3,50]},{s:[16,6]},[{p:'plate',at:'hn'}]),
 rosca_halter: stand2({s:[3,50]},{s:[16,6]},[{p:'db',at:'hn'}]),
 rosca_polia: stand2({s:[3,50]},{s:[16,6]},[{p:'cable',from:[140,148]}]),
 rosca_barra: stand2({s:[3,50]},{s:[16,6]},[{p:'bar',at:'hn'}]),
 goblet: sq({s:[12,16]},null,[{p:'plate',at:'hn'}]),
 goblet_halter: sq({s:[12,16]},null,[{p:'db',at:'hn'}]),
 agacho: sq({s:[3,46]},{s:[44,4]},[]),
 agacho_smith: sq({s:[-4,-2]},null,[{p:'rails',x:[76,118]},{p:'bar',at:'s'}],{}),
 thruster: {v:'s',hl:['legs','arms'],props:[{p:'plate',at:'hn'}],f:[P({h:[74,112],t:38,hn:{s:[12,6]},d:700}),P({hn:{s:[4,-50]},d:1100})]},
 thruster_halter: {v:'s',hl:['legs','arms'],props:[{p:'db',at:'hn'}],f:[P({h:[74,112],t:38,hn:{s:[12,4]},d:700}),P({hn:{s:[4,-50]},d:1100})]},
 agacho_salto: {v:'s',hl:['legs'],f:[P({h:[74,112],t:38,hn:{s:[-18,40]},d:300}),P({h:[96,66],fn:[98,134],ff:[92,134],fa:-30,hn:{s:[8,-48]},d:350}),P({hn:{s:[6,44]},d:600})]},
 burpee: {v:'s',hl:['legs','arms','torso'],f:[P({hn:{s:[4,46]},d:350}),P({h:[78,120],t:55,hn:[128,G],hf:[124,G],eb:'u',d:350}),Object.assign({},PU,{d:450}),P({h:[78,120],t:55,hn:[128,G],hf:[124,G],eb:'u',d:350}),P({h:[96,66],fn:[98,136],ff:[92,136],fa:-30,hn:{s:[6,-48]},d:500})]},
 swing: {v:'s',hl:['legs'],props:[{p:'plate',at:'hn'}],f:[P({hn:{s:[48,4]},d:500}),P({h:[80,88],t:70,hn:{h:[-6,8]},d:700})]},
 swing_kb: {v:'s',hl:['legs'],props:[{p:'kb',at:'hn'}],f:[P({hn:{s:[48,4]},d:500}),P({h:[80,88],t:70,hn:{h:[-6,8]},d:700})]},
 legpress: {v:'s',hl:['legs'],props:[{p:'lpseat'},{p:'sled',at:'fn'}],f:[{h:[72,118],t:-55,hn:{h:[8,2]},eb:'d',fn:[104,94],ff:[100,96],kb:'u',fa:60,d:1300},{h:[72,118],t:-55,hn:{h:[8,2]},eb:'d',fn:[128,72],ff:[124,74],kb:'u',fa:60,d:1000}]},
 extensora: {v:'s',hl:['legs'],props:[{p:'seat',x:54,y:115,w:44},{p:'back',x:56},{p:'pad',at:'fn',r:6}],f:[{h:[80,110],t:-10,hn:{h:[8,6]},eb:'d',fn:[116,146],ff:[112,146],kb:'u',d:1300},{h:[80,110],t:-10,hn:{h:[8,6]},eb:'d',fn:[150,110],ff:[146,110],kb:'u',fa:80,d:1000}]},
 flexora: {v:'s',hl:['legs'],props:[{p:'seat',x:54,y:115,w:44},{p:'back',x:56},{p:'pad',at:'fn',r:6,dy:-7}],f:[{h:[80,110],t:-10,hn:{h:[8,6]},eb:'d',fn:[150,112],ff:[146,112],kb:'u',fa:80,d:1300},{h:[80,110],t:-10,hn:{h:[8,6]},eb:'d',fn:[110,146],ff:[106,146],kb:'u',d:1000}]},
 stiff: hinge(null,null,[{p:'plate',at:'hn'}]),
 stiff_halter: hinge(null,null,[{p:'db',at:'hn'}]),
 stiff_barra: hinge(null,null,[{p:'bar',at:'hn'}]),
 afundo: {v:'s',hl:['legs'],props:[{p:'plate',at:'hn'}],f:[P({hn:{s:[12,16]},d:700}),P({h:[94,110],t:2,fn:[124,G],ff:[64,G],hn:{s:[12,16]},kb:'f',kbf:'f',fa:0,d:900}),P({hn:{s:[12,16]},d:700}),P({h:[94,110],t:2,fn:[64,G],ff:[124,G],hn:{s:[12,16]},d:900})]},
 afundo_halter: {v:'s',hl:['legs'],props:[{p:'db',at:'hn'}],f:[P({hn:{s:[2,47]},d:700}),P({h:[94,110],t:2,fn:[124,G],ff:[64,G],hn:{s:[2,47]},d:900}),P({hn:{s:[2,47]},d:700}),P({h:[94,110],t:2,fn:[64,G],ff:[124,G],hn:{s:[2,47]},d:900})]},
 bulgaro: {v:'s',hl:['legs'],props:[{p:'bench',x:28,y:118,w:40}],f:[P({h:[92,82],t:6,fn:[120,G],ff:[54,116],fa:0,hn:{s:[4,46]},d:900}),P({h:[86,112],t:14,fn:[120,G],ff:[54,116],hn:{s:[4,46]},d:1300})]},
 hip_thrust: {v:'s',hl:['legs'],props:[{p:'bench',x:16,y:112,w:46},{p:'plateFlat',at:'h'}],f:[{h:[100,134],t:-64,fn:[140,G],ff:[136,G],kb:'u',hn:{h:[0,-7]},eb:'d',d:900},{h:[104,108],t:-86,fn:[140,G],ff:[136,G],kb:'u',hn:{h:[0,-7]},eb:'d',d:1300}]},
 ponte_anilha: {v:'s',hl:['legs'],props:[{p:'mat'},{p:'plateFlat',at:'h'}],f:[{h:[98,143],t:-88,fn:[140,G],ff:[136,G],kb:'u',hn:{h:[0,-7]},eb:'d',d:900},{h:[100,122],t:-64,fn:[140,G],ff:[136,G],kb:'u',hn:{h:[0,-7]},eb:'d',d:1300}]},
 ponte: {v:'s',hl:['legs'],props:[{p:'mat'}],f:[{h:[98,143],t:-88,fn:[140,G],ff:[136,G],kb:'u',hn:[66,G],eb:'u',d:900},{h:[100,122],t:-64,fn:[140,G],ff:[136,G],kb:'u',hn:[66,G],eb:'u',d:1300}]},
 panturrilha: {v:'s',hl:['legs'],props:[{p:'step'}],f:[P({hn:{s:[3,46]},d:900}),P({h:[96,71],fn:[98,142],ff:[92,142],fa:-40,hn:{s:[3,46]},d:900})]},
 prancha: {v:'s',hl:['torso'],props:[{p:'mat'}],f:[Object.assign({},plank,{d:1600}),Object.assign({},plank,{h:[96,125],d:1600})]},
 prancha_lat: {v:'s',hl:['torso'],props:[{p:'mat'}],f:[Object.assign({},plank,{h:[96,136],t:72,d:1400}),Object.assign({},plank,{h:[96,122],t:72,d:1400})]},
 russian: front({hr:[130,92],hl:[122,94]},{hr:[78,94],hl:[70,92]},[{p:'plateF',at:'hc',r:10}],{base:{h:[100,130],fr:[122,146],fl:[78,146],kb:'u'},eb:'d',hl:['torso'],d1:700,d2:700}),
 bicicleta: {v:'s',hl:['torso'],props:[{p:'mat'}],loop:1,f:[ly({t:-70,hn:{s:[-6,-10]},fn:{h:[22,-30]},ff:{h:[66,-12]},d:500}),ly({t:-70,hn:{s:[-6,-10]},fn:{h:[66,-12]},ff:{h:[22,-30]},d:500})]},
 dead_bug: {v:'s',hl:['torso'],props:[{p:'mat'}],f:[ly({hn:{s:[0,-50]},hf:{s:[-2,-50]},fn:{h:[34,-34]},ff:{h:[30,-32]},d:800}),ly({hn:{s:[0,-50]},hf:{s:[-50,-4]},fn:{h:[70,-6]},ff:{h:[30,-32]},d:1000}),ly({hn:{s:[0,-50]},hf:{s:[-2,-50]},fn:{h:[34,-34]},ff:{h:[30,-32]},d:800}),ly({hn:{s:[-50,-4]},hf:{s:[-2,-50]},fn:{h:[34,-34]},ff:{h:[70,-6]},d:1000})]},
 elev_joelhos: {v:'s',hl:['torso','legs'],props:[{p:'wallbar'}],f:[{h:[86,80],t:-2,hn:{s:[-8,-46]},hf:{s:[-10,-46]},fn:{h:[2,70]},ff:{h:[-2,70]},kb:'f',eb:'u',d:1000},{h:[86,82],t:-6,hn:{s:[-8,-46]},hf:{s:[-10,-46]},fn:{h:[36,30]},ff:{h:[32,32]},kb:'u',eb:'u',d:1300}]},
 abd_infra: {v:'s',hl:['torso','legs'],props:[{p:'mat'}],f:[ly({fn:{h:[12,-70]},ff:{h:[8,-70]},fa:90,d:1000}),ly({fn:{h:[70,-12]},ff:{h:[66,-12]},fa:20,d:1300})]},
 woodchop: front({hr:[152,22],hl:[144,24]},{hr:[64,118],hl:[58,116]},[{p:'cable',from:[190,16],to:'hr'}],{hl:['torso','arms'],eb:'o'}),
 mountain: {v:'s',hl:['legs','torso'],loop:1,f:[Object.assign({},PU,{fn:[106,138],ff:[30,G],kb:'u',d:300}),Object.assign({},PU,{fn:[30,G],ff:[106,138],kbf:'u',d:300})]},
 remo_tiro: erg(true), hiit_remo: erg(true), remo_erg: erg(false),
 hiit: gait(true,[{p:'tread'}]), liss: gait(false,[{p:'tread',inc:1}],6), caminhada: gait(false,[]),
 hiit_bike: bike(true), liss_bike: bike(false),
 eliptico: {v:'s',hl:['legs','arms'],loop:1,props:[{p:'ellip'}],f:[{h:[96,72],t:4,fn:[118,138],ff:[80,144],hn:{s:[30,10]},hf:{s:[14,18]},eb:'d',d:420},{h:[96,70],t:4,fn:[100,134],ff:[98,146],hn:{s:[22,14]},hf:{s:[22,14]},eb:'d',d:420},{h:[96,72],t:4,fn:[80,144],ff:[118,138],hn:{s:[14,18]},hf:{s:[30,10]},eb:'d',d:420},{h:[96,70],t:4,fn:[98,146],ff:[100,134],hn:{s:[22,14]},hf:{s:[22,14]},eb:'d',d:420}]},
 hiit_corpo: front({hr:[114,98],fr:[108,G]},{hr:[142,10],fr:[126,G]},[],{hl:['legs','arms'],d1:350,d2:350})
};

/* ---------- solver ---------- */
const lerp = (a,b,k) => a+(b-a)*k;
function mix(A,B,k){const o={};for(const key in A){const a=A[key],b=B[key];if(typeof a==='number'&&typeof b==='number')o[key]=lerp(a,b,k);else if(Array.isArray(a)&&Array.isArray(b))o[key]=a.map((x,i)=>lerp(x,b[i],k));else if(a&&b&&typeof a==='object'&&typeof b==='object'&&(a.s&&b.s||a.h&&b.h)){const q=a.s?'s':'h';o[key]={[q]:a[q].map((x,i)=>lerp(x,b[q][i],k))}}else o[key]=k<.5?a:(b??a)}for(const key in B)if(!(key in o))o[key]=B[key];return o}
const ease = k => k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
function resolve(p,S,H,mir,cx){if(!p)return null;let r;if(Array.isArray(p))r=p.slice();else if(p.s)r=[S[0]+p.s[0],S[1]+p.s[1]];else if(p.h)r=[H[0]+p.h[0],H[1]+p.h[1]];return r}
function ik(a,b,l1,l2,pref){let dx=b[0]-a[0],dy=b[1]-a[1];let d=Math.hypot(dx,dy)||.01;const mx=l1+l2-.3,mn=Math.abs(l1-l2)+2;if(d>mx){dx*=mx/d;dy*=mx/d;d=mx}if(d<mn){dx*=mn/d;dy*=mn/d;d=mn}
 const ang=Math.atan2(dy,dx),al=Math.acos(cl((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1));const j1=[a[0]+l1*Math.cos(ang+al),a[1]+l1*Math.sin(ang+al)],j2=[a[0]+l1*Math.cos(ang-al),a[1]+l1*Math.sin(ang-al)];
 const j=pref==='f'?(j1[0]>j2[0]?j1:j2):pref==='b'?(j1[0]<j2[0]?j1:j2):pref==='u'?(j1[1]<j2[1]?j1:j2):(j1[1]>j2[1]?j1:j2);return[j,[a[0]+dx,a[1]+dy]]}
function solve(spec,p){
 const H=p.h;
 if(spec.v==='f'){const S=[H[0],H[1]-L.t],cx=H[0];const sR=[cx+14,S[1]+2],sL=[cx-14,S[1]+2],hR=[cx+8,H[1]],hL=[cx-8,H[1]];
  const hr=resolve(p.hr,S,H),hl=p.hl?resolve(p.hl,S,H):[2*cx-hr[0],hr[1]];
  let fr=resolve(p.fr||[cx+12,G],S,H);if(p.fr&&p.fr.h)fr=[H[0]+p.fr.h[0],H[1]+p.fr.h[1]];const fl=p.fl?resolve(p.fl,S,H):[2*cx-fr[0],fr[1]];
  const eb=p.eb||'d',kb=p.kb||'o';const pr=(x,side)=>x==='o'?(side>0?'f':'b'):x==='i'?(side>0?'b':'f'):x;
  const [eR,HR]=ik(sR,hr,L.ua,L.fa,pr(eb,1)),[eL,HL]=ik(sL,hl,L.ua,L.fa,pr(eb,-1)),[kR,FR]=ik(hR,fr,L.th,L.sh,pr(kb,1)),[kL,FL]=ik(hL,fl,L.th,L.sh,pr(kb,-1));
  return{v:'f',H,S,head:[cx,S[1]-L.nk-L.hr],sR,sL,hR,hL,eR,eL,HR,HL,kR,kL,FR,FL,hc:[(HR[0]+HL[0])/2,(HR[1]+HL[1])/2]}}
 const t=rad(p.t||0),S=[H[0]+L.t*Math.sin(t),H[1]-L.t*Math.cos(t)];const nk=[S[0]+L.nk*Math.sin(t),S[1]-L.nk*Math.cos(t)];const head=[nk[0]+L.hr*Math.sin(t),nk[1]-L.hr*Math.cos(t)];
 const hn=resolve(p.hn||{s:[2,46]},S,H),hf=p.hf?resolve(p.hf,S,H):[hn[0]-4,hn[1]-1];
 const fn=resolve(p.fn||[H[0]+2,G],S,H),ff=p.ff?resolve(p.ff,S,H):[fn[0]-6,fn[1]];
 const [eN,HN]=ik(S,hn,L.ua,L.fa,p.eb||'b'),[eF,HF]=ik(S,hf,L.ua,L.fa,p.ebf||p.eb||'b');
 const [kN,FN]=ik(H,fn,L.th,L.sh,p.kb||'f'),[kF,FF]=ik(H,ff,L.th,L.sh,p.kbf||p.kb||'f');
 return{v:'s',H,S,nk,head,eN,eF,HN,HF,kN,kF,FN,FF,fa:p.fa||0,faf:p.faf??p.fa??0}}

/* ---------- drawing ---------- */
const f1 = n => Math.round(n*10)/10;
const pl = (pts,cls) => `<polyline class="${cls}" points="${pts.map(p=>f1(p[0])+','+f1(p[1])).join(' ')}"/>`;
const foot = (A,fa,dir=1) => {const a=rad(fa);return[A,[A[0]+dir*11*Math.cos(a),A[1]-11*Math.sin(a)]]};
function propSVG(pr,J,spec,time){
 const at=k=>{if(Array.isArray(k))return k;const m={hn:J.HN||J.HR,hr:J.HR,hl:J.HL,hc:J.hc||J.HN,fn:J.FN||J.FR,h:J.H,s:J.S};return m[k]||J.H};
 const side=spec.v==='s';let o='';
 switch(pr.p){
  case 'plate':{const c=at(pr.at);o=side?`<rect class="dp-plate" x="${f1(c[0]-3)}" y="${f1(c[1]-13)}" width="6" height="26" rx="2"/>`:`<circle class="dp-plate" cx="${f1(c[0])}" cy="${f1(c[1])}" r="${pr.r||13}"/>`;break}
  case 'plateF':{const c=at(pr.at);o=`<circle class="dp-plate" cx="${f1(c[0])}" cy="${f1(c[1])}" r="${pr.r||13}"/><circle class="dp-hole" cx="${f1(c[0])}" cy="${f1(c[1])}" r="2.5"/>`;break}
  case 'plateFlat':{const c=at(pr.at);o=`<rect class="dp-plate" x="${f1(c[0]-13)}" y="${f1(c[1]-9)}" width="26" height="6" rx="2"/>`;break}
  case 'db':{const c=at(pr.at);o=side?`<circle class="dp-steel" cx="${f1(c[0])}" cy="${f1(c[1])}" r="6"/>`:'';break}
  case 'dbF':{for(const c of[J.HR,J.HL])o+=`<path class="dp-line" d="M${f1(c[0]-7)} ${f1(c[1])}h14"/><rect class="dp-steel" x="${f1(c[0]-10)}" y="${f1(c[1]-5)}" width="4" height="10" rx="1"/><rect class="dp-steel" x="${f1(c[0]+6)}" y="${f1(c[1]-5)}" width="4" height="10" rx="1"/>`;break}
  case 'kb':{const c=at(pr.at);o=`<path class="dp-line" d="M${f1(c[0]-4)} ${f1(c[1])}q4 -6 8 0"/><circle class="dp-steel" cx="${f1(c[0])}" cy="${f1(c[1]+8)}" r="8"/>`;break}
  case 'bar':{const c=at(pr.at);o=side?`<circle class="dp-plate" cx="${f1(c[0])}" cy="${f1(c[1])}" r="15"/><circle class="dp-hole" cx="${f1(c[0])}" cy="${f1(c[1])}" r="3"/>`:'';break}
  case 'bench':o=`<rect class="dp-steel" x="${pr.x}" y="${pr.y}" width="${pr.w}" height="6" rx="3"/><path class="dp-line" d="M${pr.x+8} ${pr.y+6}V${G}M${pr.x+pr.w-8} ${pr.y+6}V${G}"/>`;break;
  case 'seat':o=`<rect class="dp-steel" x="${pr.x}" y="${pr.y}" width="${pr.w}" height="6" rx="3"/><path class="dp-line" d="M${pr.x+pr.w/2} ${pr.y+6}V${G}"/>`;break;
  case 'seatF':o=`<rect class="dp-steel" x="78" y="${f1(J.H[1]+3)}" width="44" height="6" rx="3"/><path class="dp-line" d="M100 ${f1(J.H[1]+9)}V${G}"/>`;break;
  case 'back':o=`<path class="dp-line dp-thick" d="M${pr.x} 115L${pr.x-8} 62"/>`;break;
  case 'pad':{const c=at(pr.at);o=`<circle class="dp-steel" cx="${f1(c[0])}" cy="${f1(c[1]+(pr.dy||0))}" r="${pr.r||6}"/>`;break}
  case 'column':o=`<path class="dp-line dp-thick" d="M${pr.x} ${G}V50"/>`;break;
  case 'handle':{const c=J.HN;o=`<path class="dp-cable" d="M${pr.x} ${f1(c[1])}H${f1(c[0])}"/>`;break}
  case 'cable':{const c=at(pr.to||'hn');o=`<circle class="dp-steel" cx="${pr.from[0]}" cy="${pr.from[1]}" r="4"/><path class="dp-cable" d="M${pr.from[0]} ${pr.from[1]}L${f1(c[0])} ${f1(c[1])}"/>`;break}
  case 'cable2':o=`<path class="dp-line dp-thick" d="M6 10V${G}M194 10V${G}"/><path class="dp-cable" d="M194 ${pr.y}L${f1(J.HR[0])} ${f1(J.HR[1])}M6 ${pr.y}L${f1(J.HL[0])} ${f1(J.HL[1])}"/>`;break;
  case 'pulldown':o=`<path class="dp-cable" d="M100 0V${f1(J.HR[1])}"/><path class="dp-line dp-thick" d="M${f1(J.HL[0]-6)} ${f1(J.HR[1])}H${f1(J.HR[0]+6)}"/>`;break;
  case 'pullbar':o=`<path class="dp-line dp-thick" d="M40 ${pr.y}H160M40 ${pr.y}V0M160 ${pr.y}V0"/>`;break;
  case 'peck':o=`<rect class="dp-steel" x="${f1(J.eR[0]-3)}" y="${f1(J.eR[1]-20)}" width="6" height="26" rx="3"/><rect class="dp-steel" x="${f1(J.eL[0]-3)}" y="${f1(J.eL[1]-20)}" width="6" height="26" rx="3"/>`;break;
  case 'rails':o=pr.x.map(x=>`<path class="dp-line" d="M${x} 6V${G}"/>`).join('');break;
  case 'wallbar':{let d='M72 -20V'+G;for(let y=-12;y<G;y+=16)d+='M72 '+y+'h-8';o=`<path class="dp-line dp-thick" d="${d}"/>`;break}
  case 'mat':o=`<rect class="dp-mat" x="14" y="${G}" width="172" height="4" rx="2"/>`;break;
  case 'step':o=`<rect class="dp-steel" x="90" y="${G-2}" width="34" height="6" rx="2"/>`;break;
  case 'lpseat':o=`<path class="dp-line dp-thick" d="M36 86L76 124H96"/><path class="dp-line" d="M80 124V${G}"/><path class="dp-line" d="M110 112L170 44"/>`;break;
  case 'sled':{const c=J.FN;o=`<path class="dp-line dp-thick" d="M${f1(c[0]+2)} ${f1(c[1]+16)}L${f1(c[0]+18)} ${f1(c[1]-4)}"/>`;break}
  case 'tread':{const off=(time/12)%14;let d='';for(let x=24-off;x<176;x+=14)d+=`M${f1(x)} ${G+5}h6`;o=`<rect class="dp-steel" x="16" y="${G+1}" width="166" height="7" rx="3"/><path class="dp-belt" d="${d}"/><path class="dp-line dp-thick" d="M176 ${G}L170 70h-18"/>`;break}
  case 'bike':{const C=pr.c;o=`<circle class="dp-line" cx="${C[0]}" cy="${C[1]}" r="13"/><path class="dp-line dp-thick" d="M${C[0]} ${C[1]}L${f1(J.H[0])} ${f1(J.H[1]+4)}M${C[0]} ${C[1]}L144 86h-8M60 ${G}h90M${C[0]} ${C[1]}L${C[0]-20} ${G}M${C[0]} ${C[1]}L${C[0]+30} ${G}"/><rect class="dp-steel" x="${f1(J.H[0]-10)}" y="${f1(J.H[1]+2)}" width="20" height="5" rx="2"/>`;break}
  case 'erg':o=`<path class="dp-line dp-thick" d="M20 145H176"/><circle class="dp-steel" cx="172" cy="126" r="14"/><rect class="dp-steel" x="${f1(J.H[0]-12)}" y="${f1(J.H[1]+2)}" width="24" height="5" rx="2"/><path class="dp-cable" d="M160 124L${f1(J.HN[0])} ${f1(J.HN[1])}"/><path class="dp-line" d="M144 145L140 128"/>`;break;
  case 'ellip':o=`<path class="dp-line dp-thick" d="M30 ${G+4}H170M160 ${G+4}L150 40"/><path class="dp-line" d="M150 50L${f1(J.HN[0])} ${f1(J.HN[1])}"/>`;break;
 }return o}
/* ---------- anatomia ---------- */
const GM={Peito:['pec','delt'],Costas:['back','trap','uarm'],Ombros:['delt','trap'],'Braços':['uarm','farm'],Pernas:['quad','glute','ham','calf'],'Glúteos':['glute','ham'],Posterior:['ham','glute','back'],Core:['abs'],Cardio:['quad','ham','glute','calf']};
const HLM={arms:['uarm','farm','delt'],torso:['pec','abs','back'],legs:['quad','ham','glute','calf']};
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],add=(a,b)=>[a[0]+b[0],a[1]+b[1]],mul=(a,k)=>[a[0]*k,a[1]*k],len=a=>Math.hypot(a[0],a[1])||1;
function smooth(pts,closed=true){const n=pts.length;const P=i=>pts[closed?(i+n)%n:Math.max(0,Math.min(n-1,i))];let d='M'+f1(pts[0][0])+' '+f1(pts[0][1]);
 for(let i=0;i<(closed?n:n-1);i++){const p0=P(i-1),p1=P(i),p2=P(i+1),p3=P(i+2);d+='C'+f1(p1[0]+(p2[0]-p0[0])/6)+' '+f1(p1[1]+(p2[1]-p0[1])/6)+' '+f1(p2[0]-(p3[0]-p1[0])/6)+' '+f1(p2[1]-(p3[1]-p1[1])/6)+' '+f1(p2[0])+' '+f1(p2[1])}return d+(closed?'Z':'')}
const shape=(pts,cls)=>`<path class="${cls}" d="${smooth(pts)}"/>`;
const line=(pts,cls)=>`<path class="${cls}" d="${smooth(pts,false)}"/>`;
function frame(A,B){const v=sub(B,A),l=len(v),d=mul(v,1/l),p=[-d[1],d[0]];const F=(a,w)=>[A[0]+v[0]*a+p[0]*w,A[1]+v[1]*a+p[1]*w];F.l=l;return F}
const interp=(k,a)=>{if(a<=k[0][0])return k[0][1];for(let i=0;i<k.length-1;i++){const[a0,w0]=k[i],[a1,w1]=k[i+1];if(a<=a1){const s=(1-Math.cos(Math.PI*cl((a-a0)/(a1-a0||1),0,1)))/2;return w0+(w1-w0)*s}}return k[k.length-1][1]};
function band(F,kA,kB){const a0=Math.max(kA[0][0],kB[0][0]),a1=Math.min(kA[kA.length-1][0],kB[kB.length-1][0]),N=7,pts=[];
 const capE=(interp(kA,a1)-interp(kB,a1))*.32/F.l,capS=(interp(kA,a0)-interp(kB,a0))*.32/F.l;
 for(let i=0;i<=N;i++){const a=a0+(a1-a0)*i/N;pts.push(F(a,interp(kA,a)))}pts.push(F(a1+capE,(interp(kA,a1)+interp(kB,a1))/2));
 for(let i=N;i>=0;i--){const a=a0+(a1-a0)*i/N;pts.push(F(a,interp(kB,a)))}pts.push(F(a0-capS,(interp(kA,a0)+interp(kB,a0))/2));return pts}
function fibers(F,kA,kB){let o='';for(const s of[.55,.15,-.3,-.65]){const pts=[];for(let i=0;i<=5;i++){const a=.14+.72*i/5;pts.push(F(a,s>0?s*interp(kA,a):-s*interp(kB,a)))}o+=line(pts,'fb')}return o}
function sample(id,time){const spec=D[id]||D.agacho;const fr=spec.f,n=fr.length;const total=fr.reduce((a,f)=>a+(f.d||1000),0);let tt=((time%total)+total)%total,i=0;while(tt>(fr[i].d||1000)){tt-=fr[i].d||1000;i++}
 const k=ease(cl(tt/(fr[i].d||1000),0,1));const pose=mix(fr[i],fr[(i+1)%n],k);const J=solve(spec,pose);const hl=new Set(spec.hl||[]);
 const g=window.FD&&FD.EX&&FD.EX[id]?FD.EX[id].g:'';const on=new Set(GM[g]||[].concat(...[...hl].map(k=>HLM[k]||[])));return{spec,pose,J,on,total,G,L}}
function svgFor(id,time){
 const spec=D[id]||D.agacho;const fr=spec.f,n=fr.length;const total=fr.reduce((a,f)=>a+(f.d||1000),0);let tt=time%total,i=0;while(tt>(fr[i].d||1000)){tt-=fr[i].d||1000;i++}
 const k=ease(cl(tt/(fr[i].d||1000),0,1));const pose=mix(fr[i],fr[(i+1)%n],k);const J=solve(spec,pose);const hl=new Set(spec.hl||[]);
 const g=window.FD&&FD.EX&&FD.EX[id]?FD.EX[id].g:'';const on=new Set(GM[g]||[].concat(...[...hl].map(k=>HLM[k]||[])));
 const mc=p=>'mu'+(on.has(p)?' on':'');let body='';
 const props=(spec.props||[]).map(pr=>propSVG(pr,J,spec,time));const BK=['bench','seat','seatF','back','column','rails','mat','step','lpseat','tread','bike','erg','ellip','cable2','pullbar','wallbar'];const back=props.filter((_,j)=>BK.includes(spec.props[j].p)).join('');const front=props.filter((_,j)=>!BK.includes(spec.props[j].p)).join('');
 const side=J.v==='s';
 const leg=(Hp,K,F,fa,dir)=>{let o='';const T=frame(Hp,K);o+=shape(band(T,[[0,7.6],[.35,8],[1,4.8]],[[0,-7.2],[.45,-8.2],[.85,-5.4],[1,-4.8]]),mc('quad'))+fibers(T,[[0,7.6],[.35,8],[1,4.8]],[[0,-7.2],[.45,-8.2],[.85,-5.4],[1,-4.8]]);
  if(side)o+=shape(band(T,[[.12,7.4],[.4,7.8],[.9,4.6]],[[.12,2],[.9,1.2]]),mc('ham'));
  const P=T(.97,side?-3.6:0);o+=`<ellipse class="tn" cx="${f1(P[0])}" cy="${f1(P[1])}" rx="3.2" ry="3.6"/>`;
  const S2=frame(K,F);o+=shape(band(S2,[[0,4.8],[.3,6.8],[.7,3.4],[1,2.6]],[[0,-4.6],[.5,-3.7],[1,-2.4]]),'mu');
  o+=shape(band(S2,[[.04,4.6],[.3,6.6],[.68,3.1]],[[.04,.4],[.68,.6]]),mc('calf'));
  o+=shape(band(S2,[[.12,-1.4],[1,-.8]],[[.12,-3.6],[1,-2.4]]),'tn');
  if(side){const tip=foot(F,fa)[1];const Fo=frame([F[0]-dir*2,F[1]],tip);o+=shape(band(Fo,[[0,3],[.5,2.4],[1,1.3]],[[0,-2.6],[.55,-2.2],[1,-1.1]]),'tn')}
  else o+=`<ellipse class="tn" cx="${f1(F[0]+dir*3)}" cy="${f1(F[1]+1)}" rx="4.6" ry="2.6"/>`;
  return o};
 const arm=(S,E,W)=>{let o='';const U=frame(S,E);const ku=[[0,5.6],[.4,5.4],[1,3.6]],kn=[[0,-5.2],[.45,-6],[1,-3.4]];o+=shape(band(U,ku,kn),mc('uarm'))+fibers(U,ku,kn);
  const Fa=frame(E,W);const kf=[[0,3.9],[.3,4.5],[.7,2.6],[1,2.2]],kg=[[0,-3.7],[.3,-4.1],[1,-2]];o+=shape(band(Fa,kf,kg),mc('farm'))+fibers(Fa,kf,kg);
  o+=shape(band(Fa,[[.62,1.4],[1,1.5]],[[.62,-1.4],[1,-1.5]]),'tn');
  const d=sub(W,E),l=len(d),tip=add(W,mul(d,7/l));const Hd=frame(W,tip);o+=shape(band(Hd,[[0,2.1],[.5,2.7],[1,1.5]],[[0,-2.1],[.5,-2.5],[1,-1.3]]),'tn');
  const dc=add(S,mul(sub(E,S),.16));o+=`<ellipse class="${mc('delt')}" cx="${f1(dc[0])}" cy="${f1(dc[1])}" rx="6.4" ry="6.4"/>`;return o};
 if(side){
  const u=mul(sub(J.S,J.H),1/len(sub(J.S,J.H))),fw=[-u[1],u[0]],T=(up,f)=>[J.H[0]+u[0]*up+fw[0]*f,J.H[1]+u[1]*up+fw[1]*f];const TP=a=>a.map(([up,f])=>T(up,f));
  body+=`<g class="far">${leg(J.H,J.kF,J.FF,J.faf,1)}${arm(J.S,J.eF,J.HF)}</g>`;
  body+=shape(TP([[-2,8.5],[12,10.5],[24,10],[34,13.5],[42,12],[47,7],[48,-5],[44,-10],[36,-12],[24,-9],[14,-6.5],[4,-8.5],[-3,-6]]),'mu');
  body+=shape(TP([[29,9.5],[34,13],[42,11.8],[45,6],[37,4.2]]),mc('pec'));
  body+=shape(TP([[2,6.5],[13,10],[25,9.8],[27,5],[3,3.4]]),mc('abs'))+line(TP([[9,4],[10,9]]),'tn ln')+line(TP([[16,4.2],[17,9]]),'tn ln')+line(TP([[22,4.4],[23,8.9]]),'tn ln');
  body+=shape(TP([[14,-6],[26,-8.8],[37,-11.6],[44,-8.8],[36,-3.4],[24,-2.8]]),mc('back'))+shape(TP([[44,-8],[48,-3.5],[52,-2],[50,-6]]),mc('trap'));
  body+=shape(TP([[8,-6.5],[5,-11.5],[-3,-12.5],[-8,-7],[-4,-1]]),mc('glute'));
  body+=leg(J.H,J.kN,J.FN,J.fa,1);
  const nb=T(47,0),hc=J.head;const N=frame(nb,hc);body+=shape(band(N,[[0,4.6],[1,3.6]],[[0,-4.2],[1,-3.4]]),mc('trap'));
  const hx=(up,f)=>[hc[0]+u[0]*up+fw[0]*f,hc[1]+u[1]*up+fw[1]*f];
  body+=shape([[9.5,-1],[7,5],[2,8.4],[-2,9.4],[-5,8],[-8.6,5],[-9.6,0],[-7,-6.5],[0,-9.4],[6,-7.5]].map(([a,b])=>hx(a,b)),'skull');
  body+=shape([[-1,3.6],[-6.5,6.6],[-8.6,2.4],[-4.4,.4]].map(([a,b])=>hx(a,b)),'mu')+`<circle class="tn" cx="${f1(hx(0,-2)[0])}" cy="${f1(hx(0,-2)[1])}" r="2.2"/>`;
  body+=arm(J.S,J.eN,J.HN);
 }else{
  const cx=J.H[0],sy=J.S[1],hy=J.H[1],R=(pts)=>pts.map(([x,y])=>[cx+x,sy+y]),M=pts=>pts.map(([x,y])=>[cx-x,sy+y]);
  body+=leg(J.hL,J.kL,J.FL,0,-1)+leg(J.hR,J.kR,J.FR,0,1);
  const half=[[0,1],[13,-1],[16,8],[14,20],[11,32],[12.5,42],[9,49],[0,53]];
  body+=shape(R(half).concat(M(half).reverse()),'mu');
  for(const F of[R,M]){body+=shape(F([[1,2],[12,1],[15.5,8],[11.5,16.5],[1,17.5]]),mc('pec'));
   body+=shape(F([[8.2,18],[14,20],[11,32],[12.4,42],[8.4,41]]),mc('abs'));
   for(const[y0,y1]of[[19,25.5],[26.5,32.5],[33.5,41]])body+=shape(F([[1.3,y0],[7.4,y0+.4],[7.2,y1],[1.3,y1]]),mc('abs'));
   body+=line(F([[12.4,42],[2.5,51]]),'tn ln')}
  body+=line(R([[0,17],[0,49]]),'tn ln2');
  body+=shape(R([[0,-8],[6,-7],[13,-1],[6,1.5]]).concat(M([[6,1.5],[13,-1],[6,-7]])),mc('trap'));
  body+=arm(J.sL,J.eL,J.HL)+arm(J.sR,J.eR,J.HR);
  const hc=J.head;const N=frame([cx,sy-2],hc);body+=shape(band(N,[[0,4.4],[1,3.6]],[[0,-4.4],[1,-3.6]]),'mu');
  body+=`<ellipse class="skull" cx="${f1(hc[0])}" cy="${f1(hc[1])}" rx="8.2" ry="9.8"/>`;
  for(const s of[-1,1])body+=shape([[s*2.5,2],[s*7,1],[s*6.4,6.6],[s*2.6,8.4]].map(([x,y])=>[hc[0]+x,hc[1]+y]),'mu');
 }
 return `<path class="dg-ground" d="M6 ${G+0.5}H194"/>`+back+body+front}
/* ---------- player ---------- */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const live = new Set();let raf=0,last=0;
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es=>{for(const e of es){const r=e.target._demo;if(r)r.vis=e.isIntersecting}}) : null;
function loop(ts){raf=0;if(ts-last>32){last=ts;for(const r of live){if(!r.el.isConnected){live.delete(r);io&&io.unobserve(r.el);continue}if(r.vis&&r.play){r.t+=(ts-(r.prev||ts))*r.speed;r.el.innerHTML=svgFor(r.id,r.t)}r.prev=ts}}else for(const r of live)r.prev=r.prev||ts;if(live.size)raf=requestAnimationFrame(loop)}
function start(){if(!raf&&live.size)raf=requestAnimationFrame(loop)}
/* mount: svg element, id; opts.play (animate), opts.at (static time ms) */
function mount(el,id,o={}){el.setAttribute('viewBox','0 -40 200 200');const spec=D[id]||D.agacho;const tot=spec.f.reduce((a,f)=>a+(f.d||1000),0);
 const r={el,id,t:o.at!=null?o.at:(spec.f[0].d||1000)*.98,speed:o.speed||1,play:!!o.play&&!reduce,vis:true,prev:0};el._demo=r;el.innerHTML=svgFor(id,r.t);
 if(o.play!==undefined){live.add(r);io&&io.observe(el);start()}return r}
function toggle(el,on){const r=el&&el._demo;if(!r)return false;r.play=on??!r.play;r.prev=0;live.add(r);start();return r.play}
function speed(el,s){const r=el&&el._demo;if(r)r.speed=s}
return {mount,toggle,speed,has:id=>!!D[id],reduce,sample,first:id=>{const s=D[id]||D.agacho;return(s.f[0].d||1000)*.98}};
})();
