'use strict';
/* Kampung Terbuka — Satu Hari di Lembah Hujan
   Top-down open world: one full day in a rain-valley village.
   Explore freely, help 8 neighbours through a chained quest line,
   fish, farm, gather 12 memory lanterns, end at the lantern festival. */
const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
const W=1280,H=720,WORLD={w:2600,h:1900};
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
let seed=1234567;const rnd=()=>{seed=(seed*1103515245+12345)&0x7fffffff;return seed/0x7fffffff};
const rr=(a,b)=>a+rnd()*(b-a);

/* ---------- world layout ---------- */
const riverX=y=>1500+Math.sin(y*0.004)*180+Math.sin(y*0.011)*60;
const zones=[
 {name:'Pasar Pagi',x:620,y:520,r:300},{name:'Warung Kopi Bu Tini',x:900,y:760,r:190},
 {name:'Sawah Bertingkat',x:420,y:1250,r:380},{name:'Sungai Jernih',x:1500,y:950,r:320},
 {name:'Kebun Cabai',x:1050,y:1350,r:280},{name:'Hutan Bambu',x:2050,y:480,r:360},
 {name:'Air Terjun Pelangi',x:2250,y:1300,r:300},{name:'Lapangan Festival',x:1150,y:420,r:260},
 {name:'Masjid Al-Ikhlas',x:820,y:380,r:170},{name:'Bukit Pandang',x:300,y:300,r:260}];
const buildings=[
 {x:520,y:430,w:150,h:95,c:'#b8542e',roof:'#7c3520',label:'PASAR'},
 {x:720,y:600,w:110,h:80,c:'#d9a441',roof:'#8a5a1e',label:'TOKO'},
 {x:845,y:700,w:130,h:90,c:'#c96f3b',roof:'#6e3a1c',label:'WARUNG KOPI'},
 {x:760,y:300,w:120,h:95,c:'#e8e2d0',roof:'#2e7d6b',label:'MASJID',dome:true},
 {x:1080,y:330,w:90,h:70,c:'#a85f38',roof:'#5f3a20',label:'BALAI'},
 {x:430,y:760,w:100,h:75,c:'#c98a4b',roof:'#7a4a24',label:'RUMAH'},
 {x:1180,y:620,w:105,h:78,c:'#b87347',roof:'#68401f',label:'RUMAH'},
 {x:980,y:1050,w:110,h:80,c:'#d9a441',roof:'#8a5a1e',label:'LUMBUNG'},
 {x:1750,y:850,w:100,h:75,c:'#a85f38',roof:'#5f3a20',label:'RUMAH'},
 {x:1950,y:1050,w:95,h:72,c:'#c96f3b',roof:'#6e3a1c',label:'SAUNG'}];
const trees=[],bamboos=[],flowers=[],rocks=[],stalls=[];
for(let i=0;i<260;i++){const x=rr(40,WORLD.w-40),y=rr(40,WORLD.h-40);
 if(Math.abs(x-riverX(y))<90)continue;
 if(buildings.some(b=>x>b.x-50&&x<b.x+b.w+50&&y>b.y-60&&y<b.y+b.h+50))continue;
 if(x>1800&&y<900){bamboos.push({x,y,h:rr(60,110)})}else trees.push({x,y,s:rr(.7,1.5),hue:rr(-14,14)})}
for(let i=0;i<420;i++)flowers.push({x:rr(30,WORLD.w-30),y:rr(30,WORLD.h-30),c:['#f6c453','#ef7d9b','#ffffff','#b388eb'][(rnd()*4)|0]});
for(let i=0;i<70;i++)rocks.push({x:rr(40,WORLD.w-40),y:rr(40,WORLD.h-40),s:rr(6,20)});
for(let i=0;i<8;i++)stalls.push({x:470+(i%4)*105,y:560+((i/4)|0)*95,c:['#d94f30','#2e8b7a','#e0a100','#7a4fa3'][i%4]});
const lanternSpots=[[300,300],[620,470],[980,860],[1500,300],[2050,480],[2250,1240],[420,1250],[1050,1350],
 [1150,420],[820,360],[1750,850],[1350,1600]].map((p,i)=>({x:p[0],y:p[1],got:false,i}));
const farmPlots=[];for(let i=0;i<12;i++)farmPlots.push({x:950+(i%4)*70,y:1280+((i/4)|0)*62,stage:(i%3),t:rr(0,20)});
const fishSpots=[{x:riverX(700)-70,y:700},{x:riverX(1150)-70,y:1150},{x:2180,y:1380}];

/* ---------- NPCs ---------- */
const NPCDEF=[
 {name:'Bu Tini',role:'Pemilik warung kopi',c:'#c0392b',skin:'#c98a5e',home:[900,760],work:[880,735],lines:['Kopi tubruknya masih panas, Nak. Duduk dulu.','Hujan di lembah ini berkah, sawah jadi hijau.','Kalau ke pasar, titip salam buat Pak Darma ya.']},
 {name:'Pak Darma',role:'Pedagang pasar',c:'#2471a3',skin:'#a8744a',home:[620,520],work:[585,500],lines:['Cabai hari ini pedasnya nampol!','Pasar pagi paling ramai sebelum jam sembilan.','Rezeki itu kayak sungai, mengalir terus.']},
 {name:'Sari',role:'Petani cabai',c:'#229954',skin:'#d9a066',home:[1050,1350],work:[1010,1320],lines:['Cabai rawitku merah semua minggu ini.','Tolong panenkan ya, tanganku lagi pegal.','Tanah basah habis hujan itu paling subur.']},
 {name:'Pak Haji Rahman',role:'Penjaga masjid',c:'#ecf0f1',skin:'#b98a5e',home:[820,380],work:[820,430],lines:['Assalamualaikum. Lembah ini titipan, jaga baik-baik.','Festival lentera malam ini, jangan sampai terlewat.','Anak-anak ngaji sore nanti, ramai sekali.']},
 {name:'Dimas',role:'Pemuda jembatan',c:'#7d3c98',skin:'#c98a5e',home:[1500,950],work:[1430,900],lines:['Jembatan bambu ini goyang kalau hujan deras.','Aku butuh bambu kuat dari hutan sebelah timur.','Seberang sungai pemandangannya juara.']},
 {name:'Nenek Warti',role:'Penjaga lentera',c:'#935116',skin:'#a8744a',home:[1150,420],work:[1150,470],lines:['Dua belas lentera kenangan tersebar di lembah, Nak.','Setiap lentera menyimpan satu cerita kampung ini.','Kumpulkan semua, festival malam ini akan bercahaya.']},
 {name:'Bimo',role:'Nelayan sungai',c:'#148f77',skin:'#8a5a3b',home:[1750,850],work:[1400,1150],lines:['Ikan mas langka cuma muncul pas hujan, serius.','Mancing itu sabar, umpan, dan doa.','Sungai jernih ini jangan dikotori ya.']},
 {name:'Mbak Rina',role:'Guru & pencari kucing',c:'#d35400',skin:'#e0aa7e',home:[430,760],work:[650,650],lines:['Momo kucingku hilang sejak pagi, oranye-putih.','Anak-anak sekolah libur, kampung jadi ramai.','Kalau ketemu Momo, kabari aku ya!']}];
const npcs=NPCDEF.map((d,i)=>({...d,x:d.home[0],y:d.home[1],tx:d.home[0],ty:d.home[1],dir:1,phase:rnd()*9,talk:0}));

/* ---------- state ---------- */
const S={mode:'title',t:0,day:0.16,weather:'cerah',rain:0,weatherT:50,
 px:900,py:880,dir:1,walk:0,stamina:100,coins:25,inv:{paket:0,cabai:0,ikan:0,ikanMas:0,bambu:0},
 quest:0,questDone:[],lanterns:0,fishCaught:0,harvested:0,photos:0,score:0,
 dialog:null,toast:null,toastT:0,fishState:null,catFound:false,bridgeFixed:false,ending:false,paused:false};
const QUESTS=[
 {title:'Antar Paket Warung',desc:'Ambil paket di Warung Bu Tini (E), antar ke Pak Darma di Pasar.',target:()=>S.inv.paket?npcs[1]:npcs[0]},
 {title:'Kucing Hilang Momo',desc:'Cari Momo si kucing oranye di dekat sawah, lalu lapor ke Mbak Rina.',target:()=>S.catFound?npcs[7]:{x:520,y:1180}},
 {title:'Panen Cabai Sari',desc:'Panen 5 cabai di Kebun Cabai (E di petak merah), serahkan ke Sari.',target:()=>S.inv.cabai>=5?npcs[2]:{x:1050,y:1350}},
 {title:'Jembatan Bambu Dimas',desc:'Ambil 3 bambu di Hutan Bambu (E), bawa ke Dimas di sungai.',target:()=>S.inv.bambu>=3?npcs[4]:{x:2050,y:480}},
 {title:'Ikan Mas Hujan',desc:'Mancing di sungai (E di tepi air). Ikan mas langka muncul saat hujan!',target:()=>S.inv.ikanMas?npcs[6]:fishSpots[0]},
 {title:'Festival Lentera',desc:'Kumpulkan lentera kenangan, lalu ke Lapangan Festival saat malam (setelah 19:00).',target:()=>({x:1150,y:420})}];
const cat={x:520,y:1180,dir:1,phase:0};
function toast(msg){S.toast=msg;S.toastT=3.6}
function save(){try{localStorage.setItem('kampung-terbuka',JSON.stringify({coins:S.coins,lanterns:S.lanterns,quest:S.quest,score:S.score}))}catch(e){}}

/* ---------- input ---------- */
const keys={};let joyVec={x:0,y:0},touchRun=false;
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;
 if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase()))e.preventDefault();
 KAudio.init();
 if(S.mode==='title'&&(e.key==='Enter'||e.key===' '))startDay();
 else if(e.key.toLowerCase()==='e')interact();
 else if(e.key.toLowerCase()==='m')toast(KAudio.toggleMute()?'Suara mati':'Suara nyala');
 else if(e.key.toLowerCase()==='p'){S.paused=!S.paused;toast(S.paused?'Jeda':'Lanjut')}
 else if(e.key.toLowerCase()==='f')photo()});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
cv.addEventListener('pointerdown',()=>{KAudio.init();if(S.mode==='title')startDay()});
const joy=document.getElementById('joy'),knob=document.getElementById('knob');let joyId=null;
joy.addEventListener('pointerdown',e=>{joyId=e.pointerId;joy.setPointerCapture(joyId)});
joy.addEventListener('pointermove',e=>{if(e.pointerId!==joyId)return;const r=joy.getBoundingClientRect();
 let dx=e.clientX-(r.left+59),dy=e.clientY-(r.top+59);const m=Math.hypot(dx,dy)||1,c=Math.min(m,42);
 dx=dx/m*c;dy=dy/m*c;knob.style.left=(39+dx)+'px';knob.style.top=(39+dy)+'px';joyVec={x:dx/42,y:dy/42}});
const joyEnd=()=>{joyId=null;joyVec={x:0,y:0};knob.style.left='39px';knob.style.top='39px'};
joy.addEventListener('pointerup',joyEnd);joy.addEventListener('pointercancel',joyEnd);
document.getElementById('btnE').addEventListener('click',()=>{KAudio.init();if(S.mode==='title')startDay();else interact()});
const br=document.getElementById('btnRun');
br.addEventListener('pointerdown',()=>touchRun=true);br.addEventListener('pointerup',()=>touchRun=false);

function startDay(){if(S.mode!=='title')return;S.mode='play';KAudio.blip();
 toast('Selamat pagi di Lembah Hujan! Ikuti penanda kuning, tekan E untuk berinteraksi.')}

/* ---------- interaction ---------- */
function nearNPC(){let best=null,bd=85;for(const n of npcs){const d=dist({x:S.px,y:S.py},n);if(d<bd){bd=d;best=n}}return best}
function say(n,text){S.dialog={name:n.name+' · '+n.role,text,t:4.5};KAudio.blip()}
function completeQuest(i,reward,msg){if(S.quest!==i)return;S.questDone.push(i);S.quest=i+1;S.coins+=reward;S.score+=200+reward*2;
 KAudio.quest();toast('Quest selesai! +'+reward+' koin. '+msg);save()}
function interact(){
 if(S.mode!=='play'||S.ending)return;
 if(S.fishState){ // reel in
   const f=S.fishState;if(f.phase==='bite'){const rare=S.rain>0.4&&Math.random()<0.75;
     if(rare){S.inv.ikanMas++;toast('Dapat IKAN MAS LANGKA berkilau! Bawa ke Bimo.')}else{S.inv.ikan++;S.coins+=6;toast('Dapat ikan sungai! +6 koin.')}
     S.fishCaught++;S.score+=rare?150:40;KAudio.coin()}
   else toast('Terlalu cepat... ikan kabur.');
   S.fishState=null;return}
 const n=nearNPC();
 // lantern pickup (only when no neighbour is closer to talk to)
 for(const L of lanternSpots)if(!L.got&&dist({x:S.px,y:S.py},L)<55&&(!n||dist({x:S.px,y:S.py},L)<dist({x:S.px,y:S.py},n))){
   L.got=true;S.lanterns++;S.score+=100;KAudio.lantern();
   toast('Lentera kenangan '+S.lanterns+'/12 terkumpul!');save();return}
 if(dist({x:S.px,y:S.py},cat)<70&&!S.catFound){S.catFound=true;KAudio.pop();
   toast('Ketemu Momo! Dia mengikutimu. Lapor ke Mbak Rina.');return}
 // farm
 for(const p of farmPlots)if(dist({x:S.px,y:S.py},p)<52&&(!n||dist({x:S.px,y:S.py},p)<dist({x:S.px,y:S.py},n))){
   if(p.stage===2){p.stage=0;p.t=0;S.inv.cabai++;S.harvested++;S.score+=25;KAudio.pop();
     toast('Panen cabai! ('+S.inv.cabai+' di tas)')}else{p.stage=Math.min(2,p.stage+1);KAudio.splash();toast('Menyiram tanaman cabai...')}
   return}
 // bamboo
 if(S.px>1780&&S.py<920&&S.inv.bambu<6){const b=bamboos.find(b=>dist({x:S.px,y:S.py},b)<60);
   if(b){S.inv.bambu++;S.score+=20;KAudio.pop();toast('Ambil bambu kuat ('+S.inv.bambu+'/3)');return}}
 // fishing spot
 for(const f of fishSpots)if(dist({x:S.px,y:S.py},f)<95&&(!n||dist({x:S.px,y:S.py},f)<dist({x:S.px,y:S.py},n))){
   S.fishState={phase:'wait',t:rr(1.6,4.2)};KAudio.splash();toast('Melempar kail... tunggu tanda seru, lalu tekan E!');return}
 if(!n){toast('Tidak ada yang bisa diajak bicara di sini. Dekati warga / titik bercahaya.');return}
 n.talk++;
 // quest logic by NPC
 if(n===npcs[0]&&S.quest===0&&!S.inv.paket){S.inv.paket=1;say(n,'Tolong antar paket kopi ini ke Pak Darma di pasar ya, Nak.');return}
 if(n===npcs[1]&&S.quest===0&&S.inv.paket){S.inv.paket=0;say(n,'Nah, kopi Bu Tini! Ini upahnya, terima kasih.');
   completeQuest(0,30,'Mbak Rina kehilangan kucingnya...');return}
 if(n===npcs[7]&&S.quest===1&&S.catFound){say(n,'MOMO! Makasih banyak ya, ini koin buat kamu.');
   completeQuest(1,25,'Sari butuh bantuan panen cabai.');return}
 if(n===npcs[2]&&S.quest===2&&S.inv.cabai>=5){S.inv.cabai-=5;say(n,'Wah merah semua! Kamu memang rajin.');
   completeQuest(2,35,'Dimas di sungai butuh bambu.');return}
 if(n===npcs[4]&&S.quest===3&&S.inv.bambu>=3){S.inv.bambu-=3;S.bridgeFixed=true;say(n,'Jembatan beres! Sekarang aman dilewati.');
   completeQuest(3,40,'Bimo menantangmu mancing ikan mas saat hujan.');return}
 if(n===npcs[6]&&S.quest===4&&S.inv.ikanMas){S.inv.ikanMas=0;say(n,'Ikan mas hujan! Legenda sungai itu nyata!');
   completeQuest(4,60,'Malam ini festival lentera di lapangan.');return}
 if(n===npcs[5]){say(n,S.lanterns>=12?'Semua lentera terkumpul! Festival akan sangat terang.':
   'Lentera kenanganmu '+S.lanterns+' dari 12. Cari titik bercahaya di peta ya.');return}
 const line=n.lines[(n.talk-1)%n.lines.length];
 say(n,line+(S.rain>0.4?' (sambil berteduh dari hujan)':''));
}
function photo(){if(S.mode!=='play')return;const z=zones.find(z=>dist({x:S.px,y:S.py},z)<z.r);
 S.photos++;S.score+=30;KAudio.pop();toast('Foto '+(z?z.name:'Lembah Hujan')+' tersimpan! (+30 skor)')}

/* ---------- update ---------- */
function daylight(){ // 0 night .. 1 noon ; day 0..1 = 06:00..22:00+ 
 const h=6+S.day*17;return clamp(Math.sin((h-6)/13*Math.PI),0,1)}
function clockStr(){const h=6+S.day*17,hh=Math.floor(h)%24,mm=Math.floor((h%1)*60);
 return String(hh).padStart(2,'0')+':'+String(mm).padStart(2,'0')}
function update(dt){
 S.t+=dt;
 if(S.toastT>0)S.toastT-=dt;
 if(S.dialog){S.dialog.t-=dt;if(S.dialog.t<0)S.dialog=null}
 if(S.mode!=='play'||S.paused)return;
 // day + weather
 S.day+=dt/480; // full day ~8 minutes
 S.weatherT-=dt;
 if(S.weatherT<0){S.weatherT=rr(45,90);const r=Math.random();
   S.weather=r<0.45?'cerah':r<0.72?'mendung':'hujan';
   if(S.weather==='hujan')toast('Hujan turun di lembah... ikan mas muncul di sungai!')}
 const rainTarget=S.weather==='hujan'?1:S.weather==='mendung'?0.15:0;
 S.rain=lerp(S.rain,rainTarget,dt*0.5);
 // movement
 let mx=(keys['d']||keys['arrowright']?1:0)-(keys['a']||keys['arrowleft']?1:0)+joyVec.x;
 let my=(keys['s']||keys['arrowdown']?1:0)-(keys['w']||keys['arrowup']?1:0)+joyVec.y;
 const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
 const running=(keys['shift']||touchRun)&&S.stamina>1&&m>0.1;
 const speed=running?330:195;
 if(m>0.08&&!S.fishState){S.px=clamp(S.px+mx*speed*dt,30,WORLD.w-30);
   S.py=clamp(S.py+my*speed*dt,40,WORLD.h-30);S.walk+=dt*(running?13:9);
   if(Math.abs(mx)>0.1)S.dir=mx>0?1:-1;
   S.stamina=clamp(S.stamina+(running?-16:7)*dt,0,100);
   // river slows unless bridge fixed near crossing
   if(Math.abs(S.px-riverX(S.py))<55&&!(S.bridgeFixed&&Math.abs(S.py-900)<70))S.px-=mx*speed*dt*0.55;
 }else S.stamina=clamp(S.stamina+11*dt,0,100);
 // NPC schedules: home morning/evening, work midday, festival at night
 const h=6+S.day*17;
 for(const n of npcs){let dest;
   if(h>=19)dest=[1150+Math.cos(n.phase)*180,420+Math.sin(n.phase)*110];
   else if(h<8||h>17.5)dest=n.home;else dest=n.work;
   n.tx=dest[0]+Math.sin(S.t*0.35+n.phase)*36;n.ty=dest[1]+Math.cos(S.t*0.28+n.phase)*26;
   const d=Math.hypot(n.tx-n.x,n.ty-n.y);
   if(d>8){n.x+=(n.tx-n.x)/d*62*dt;n.y+=(n.ty-n.y)/d*62*dt;n.dir=n.tx>n.x?1:-1;n.phase+=dt*7}}
 // cat follows after found
 if(S.catFound){const d=dist(cat,{x:S.px,y:S.py});
   if(d>55){cat.x+=(S.px-cat.x)/d*210*dt;cat.y+=(S.py-cat.y)/d*210*dt;cat.dir=S.px>cat.x?1:-1}}
 cat.phase+=dt*6;
 // farm growth
 for(const p of farmPlots){p.t+=dt;if(p.t>26&&p.stage<2){p.stage++;p.t=0}}
 // fishing
 if(S.fishState){const f=S.fishState;f.t-=dt;
   if(f.phase==='wait'&&f.t<0){f.phase='bite';f.t=0.85;KAudio.pop()}
   else if(f.phase==='bite'&&f.t<0){S.fishState=null;toast('Ikan lepas... coba lagi.')}}
 // festival ending
 if(S.quest>=5&&h>=19&&dist({x:S.px,y:S.py},{x:1150,y:420})<240&&!S.ending){
   S.ending=true;S.score+=S.lanterns*50+S.coins;KAudio.festival();save()}
 if(S.day>1.02&&!S.ending){S.ending=true;S.score+=S.lanterns*50;KAudio.festival()}
 KAudio.update(dt,{rain:S.rain,day:daylight(),
   river:clamp(1-Math.abs(S.px-riverX(S.py))/700,0,1)});
}

/* ---------- drawing helpers ---------- */
function rr2(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);
 ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function person(x,y,c,skin,dir,walk,name,role){
 ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,y+16,15,5,0,0,7);ctx.fill();
 const bob=Math.abs(Math.sin(walk))*3,leg=Math.sin(walk)*7;
 ctx.strokeStyle='#3a2c22';ctx.lineWidth=6;ctx.lineCap='round';
 ctx.beginPath();ctx.moveTo(x,y+2-bob);ctx.lineTo(x+leg,y+17);ctx.moveTo(x,y+2-bob);ctx.lineTo(x-leg,y+17);ctx.stroke();
 ctx.fillStyle=c;rr2(x-11,y-24-bob,22,28,8);ctx.fill();
 ctx.fillStyle=skin;ctx.beginPath();ctx.arc(x,y-34-bob,10,0,7);ctx.fill();
 ctx.fillStyle='#2b1c12';ctx.beginPath();ctx.arc(x,y-38-bob,10,Math.PI,0);ctx.fill();
 ctx.fillStyle='#fff';ctx.fillRect(x+dir*3-2,y-35-bob,4,4);
 if(name){ctx.font='700 13px Georgia';ctx.textAlign='center';
   const w=ctx.measureText(name).width+14;
   ctx.fillStyle='rgba(20,30,20,.72)';rr2(x-w/2,y-66-bob,w,19,9);ctx.fill();
   ctx.fillStyle='#ffe9b8';ctx.fillText(name,x,y-52-bob)}}
function treeDraw(t,cam){
 const x=t.x-cam.x,y=t.y-cam.y;if(x<-90||y<-120||x>W+90||y>H+90)return;
 ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(x+10,y+8,30*t.s,9*t.s,0,0,7);ctx.fill();
 ctx.fillStyle='#5a3d24';ctx.fillRect(x-4*t.s,y-26*t.s,8*t.s,30*t.s);
 for(let i=0;i<3;i++){ctx.fillStyle=`hsl(${118+t.hue},42%,${26+i*6}%)`;
  ctx.beginPath();ctx.arc(x+(i-1)*15*t.s,y-(44+i*13)*t.s,(30-i*5)*t.s,0,7);ctx.fill()}
 ctx.fillStyle='rgba(255,240,180,.20)';ctx.beginPath();ctx.arc(x-12*t.s,y-62*t.s,13*t.s,0,7);ctx.fill()}
function buildingDraw(b,cam,dl){
 const x=b.x-cam.x,y=b.y-cam.y;if(x<-260||y<-220||x>W+60||y>H+60)return;
 ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(x+8,y+b.h-4,b.w,12);
 ctx.fillStyle=b.c;ctx.fillRect(x,y,b.w,b.h);
 ctx.fillStyle='rgba(255,255,255,.14)';ctx.fillRect(x,y,b.w,10);
 ctx.fillStyle=b.roof;ctx.beginPath();ctx.moveTo(x-14,y+6);ctx.lineTo(x+b.w/2,y-42);ctx.lineTo(x+b.w+14,y+6);ctx.closePath();ctx.fill();
 if(b.dome){ctx.fillStyle='#2e9d84';ctx.beginPath();ctx.arc(x+b.w/2,y-38,26,Math.PI,0);ctx.fill();
  ctx.fillRect(x+b.w/2-2,y-78,4,18);ctx.beginPath();ctx.arc(x+b.w/2,y-82,5,0,7);ctx.fill()}
 ctx.fillStyle='#4a2f1c';ctx.fillRect(x+b.w/2-13,y+b.h-42,26,42);
 const lit=dl<0.45;
 for(const wx of[x+16,x+b.w-38]){ctx.fillStyle=lit?'#ffd873':'#bfe3ea';ctx.fillRect(wx,y+26,22,24);
  ctx.strokeStyle='#4a2f1c';ctx.lineWidth=3;ctx.strokeRect(wx,y+26,22,24);
  if(lit){const g=ctx.createRadialGradient(wx+11,y+38,2,wx+11,y+38,52);
   g.addColorStop(0,'rgba(255,200,90,.45)');g.addColorStop(1,'rgba(255,200,90,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(wx+11,y+38,52,0,7);ctx.fill()}}
 ctx.font='700 13px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff3d6';
 ctx.fillText(b.label,x+b.w/2,y+18)}

/* ---------- render ---------- */
function render(){
 const dl=daylight();
 const cam={x:clamp(S.px-W/2,0,WORLD.w-W),y:clamp(S.py-H/2,0,WORLD.h-H)};
 // grass base with mow stripes
 ctx.fillStyle='#5d9c4e';ctx.fillRect(0,0,W,H);
 for(let i=0;i<14;i++){ctx.fillStyle=i%2?'rgba(255,255,255,.045)':'rgba(0,60,0,.05)';
  ctx.fillRect(0,((i*150-cam.y)%2100+2100)%2100-150,W,150)}
 // sawah terraces
 for(let rI=0;rI<5;rI++)for(let cI=0;cI<4;cI++){
  const x=140+cI*210-cam.x,y=1030+rI*130-cam.y;if(x<-260||y<-180||x>W||y>H)continue;
  ctx.fillStyle=['#8fbf4d','#a5cc55','#7fb84a','#b7d96a'][(rI+cI)%4];
  rr2(x,y,190,112,18);ctx.fill();
  ctx.strokeStyle='rgba(90,140,60,.8)';ctx.lineWidth=3;rr2(x,y,190,112,18);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,220,.35)';ctx.lineWidth=2;
  for(let s=0;s<5;s++){ctx.beginPath();ctx.moveTo(x+14,y+18+s*20);ctx.lineTo(x+176,y+12+s*20);ctx.stroke()}}
 // dirt paths
 ctx.strokeStyle='#c9a86a';ctx.lineCap='round';
 const path=(pts,w)=>{ctx.lineWidth=w;ctx.beginPath();pts.forEach((p,i)=>{
   const x=p[0]-cam.x,y=p[1]-cam.y;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()};
 path([[300,300],[620,500],[900,760],[1050,1100],[1050,1350]],46);
 path([[620,500],[900,450],[1150,420],[1430,700],[1750,850],[2050,900],[2250,1300]],42);
 path([[900,760],[1250,900],[1430,900]],38);
 path([[620,500],[520,900],[520,1180]],34);
 ctx.strokeStyle='rgba(160,120,70,.5)';path([[300,300],[620,500],[900,760]],10);
 // river
 ctx.beginPath();for(let y=-40;y<=WORLD.h+40;y+=40){const x=riverX(y)-cam.x;
  y===-40?ctx.moveTo(x,y-cam.y):ctx.lineTo(x,y-cam.y)}
 ctx.strokeStyle='#3f9db8';ctx.lineWidth=118;ctx.stroke();
 ctx.strokeStyle='#63c3d9';ctx.lineWidth=88;ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=3;
 for(let i=0;i<26;i++){const y=((i*173+S.t*55)%WORLD.h),x=riverX(y)-cam.x+Math.sin(i*7)*26;
  ctx.beginPath();ctx.moveTo(x-22,y-cam.y);ctx.quadraticCurveTo(x,y-cam.y-7,x+22,y-cam.y);ctx.stroke()}
 // waterfall
 {const x=2280-cam.x,y=1210-cam.y;
  ctx.fillStyle='#8a8f7a';ctx.beginPath();ctx.ellipse(x,y,150,90,0,0,7);ctx.fill();
  const grd=ctx.createLinearGradient(x,y-160,x,y+90);grd.addColorStop(0,'#dff6ff');grd.addColorStop(1,'#5fb8d4');
  ctx.fillStyle=grd;ctx.fillRect(x-34,y-170,68,250);
  ctx.fillStyle='rgba(255,255,255,.75)';
  for(let i=0;i<8;i++){const fy=y-160+((S.t*260+i*34)%240);ctx.fillRect(x-28+((i*13)%48),fy,5,26)}
  ctx.beginPath();ctx.ellipse(x,y+96,105,30,0,0,7);ctx.fillStyle='#7fd0e6';ctx.fill();
  if(dl>0.5&&S.rain<0.4){ctx.lineWidth=9;['#e74c3c','#f39c12','#f7dc6f','#58d68d','#5dade2'].forEach((c,i)=>{
   ctx.strokeStyle=c+'aa';ctx.beginPath();ctx.arc(x,y+70,120-i*10,Math.PI*1.08,Math.PI*1.72);ctx.stroke()})}}
 // bridge
 {const bx=riverX(900)-cam.x,by=900-cam.y;
  ctx.fillStyle=S.bridgeFixed?'#9a6b3f':'#7a5a38';
  for(let i=0;i<9;i++)ctx.fillRect(bx-78+i*18,by-16+(S.bridgeFixed?0:Math.sin(i)*3),15,34);
  ctx.strokeStyle='#5a3d24';ctx.lineWidth=5;ctx.beginPath();
  ctx.moveTo(bx-84,by-22);ctx.lineTo(bx+84,by-22);ctx.moveTo(bx-84,by+22);ctx.lineTo(bx+84,by+22);ctx.stroke()}
 // farm plots
 for(const p of farmPlots){const x=p.x-cam.x,y=p.y-cam.y;if(x<-90||y<-90||x>W+90||y>H+90)continue;
  ctx.fillStyle='#6e4a2c';rr2(x-28,y-22,56,46,8);ctx.fill();
  ctx.strokeStyle='#54371f';ctx.lineWidth=2;for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(x-22,y-12+i*13);ctx.lineTo(x+22,y-12+i*13);ctx.stroke()}
  if(p.stage>0)for(let i=0;i<6;i++){const gx=x-18+(i%3)*18,gy=y-8+((i/3)|0)*18;
   ctx.strokeStyle='#2e8b3a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(gx,gy+8);ctx.lineTo(gx,gy-6-p.stage*5);ctx.stroke();
   if(p.stage===2){ctx.fillStyle='#e02318';ctx.beginPath();ctx.ellipse(gx+5,gy-8,4,8,.5,0,7);ctx.fill()}}}
 // market stalls
 for(const st of stalls){const x=st.x-cam.x,y=st.y-cam.y;if(x<-160||y<-160||x>W+60||y>H+60)continue;
  ctx.fillStyle='#8a5a34';ctx.fillRect(x,y+26,86,34);
  for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#fff3d6':st.c;ctx.fillRect(x-6+i*20,y,20,30)}
  const cols=['#e74c3c','#f39c12','#27ae60','#8e44ad'];
  for(let i=0;i<10;i++){ctx.fillStyle=cols[i%4];ctx.beginPath();ctx.arc(x+10+i*8,y+40+(i%2)*10,6,0,7);ctx.fill()}}
 // flowers + rocks
 for(const f of flowers){const x=f.x-cam.x,y=f.y-cam.y;if(x<-10||y<-10||x>W+10||y>H+10)continue;
  ctx.fillStyle=f.c;ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill()}
 for(const r of rocks){const x=r.x-cam.x,y=r.y-cam.y;if(x<-30||y<-30||x>W+30||y>H+30)continue;
  ctx.fillStyle='#9aa08e';ctx.beginPath();ctx.ellipse(x,y,r.s,r.s*.65,0,0,7);ctx.fill()}
 // buildings sorted, bamboo, trees behind/in front by y
 const drawables=[];
 buildings.forEach(b=>drawables.push({y:b.y+b.h,f:()=>buildingDraw(b,cam,dl)}));
 trees.forEach(t=>drawables.push({y:t.y,f:()=>treeDraw(t,cam)}));
 bamboos.forEach(b=>drawables.push({y:b.y,f:()=>{const x=b.x-cam.x,y=b.y-cam.y;
   if(x<-60||y<-160||x>W+60||y>H+60)return;
   for(let i=-1;i<2;i++){ctx.strokeStyle='#3f9e4d';ctx.lineWidth=7;ctx.beginPath();
    ctx.moveTo(x+i*13,y);ctx.quadraticCurveTo(x+i*16,y-b.h*.6,x+i*22,y-b.h);ctx.stroke();
    ctx.strokeStyle='#2c7a38';ctx.lineWidth=2;for(let s=1;s<4;s++){const sy=y-b.h*s/4;
     ctx.beginPath();ctx.moveTo(x+i*13-5,sy);ctx.lineTo(x+i*13+5,sy);ctx.stroke()}
    ctx.fillStyle='#57b96a';ctx.beginPath();ctx.ellipse(x+i*22,y-b.h,20,9,.6,0,7);ctx.fill()}}}));
 npcs.forEach(n=>drawables.push({y:n.y,f:()=>person(n.x-cam.x,n.y-cam.y,n.c,n.skin,n.dir,n.phase,n.name)}));
 drawables.push({y:cat.y,f:()=>{const x=cat.x-cam.x,y=cat.y-cam.y,bob=Math.abs(Math.sin(cat.phase))*2;
   ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,y+8,16,5,0,0,7);ctx.fill();
   ctx.fillStyle='#e8912d';ctx.beginPath();ctx.ellipse(x,y-bob,17,10,0,0,7);ctx.fill();
   ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(x+3,y+3-bob,10,6,0,0,7);ctx.fill();
   ctx.fillStyle='#e8912d';ctx.beginPath();ctx.arc(x+cat.dir*15,y-7-bob,9,0,7);ctx.fill();
   ctx.beginPath();ctx.moveTo(x+cat.dir*15-7,y-13-bob);ctx.lineTo(x+cat.dir*15-3,y-21-bob);ctx.lineTo(x+cat.dir*15+1,y-13-bob);ctx.fill();
   ctx.strokeStyle='#e8912d';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-cat.dir*16,y-2-bob);
   ctx.quadraticCurveTo(x-cat.dir*28,y-16-bob,x-cat.dir*22,y-24-bob+Math.sin(cat.phase)*3);ctx.stroke();
   ctx.font='700 12px Georgia';ctx.textAlign='center';ctx.fillStyle='#fff3d6';ctx.fillText('Momo',x,y-28-bob)}});
 drawables.push({y:S.py,f:()=>{const x=S.px-cam.x,y=S.py-cam.y;
   person(x,y,'#e0a100','#d9a066',S.dir,S.walk,'Kamu');
   ctx.fillStyle='#8a5a1e';ctx.beginPath();ctx.ellipse(x,y-44-Math.abs(Math.sin(S.walk))*3,17,5,0,0,7);ctx.fill();
   ctx.fillRect(x-9,y-56-Math.abs(Math.sin(S.walk))*3,18,12);
   if(S.fishState){ctx.strokeStyle='#5a3d24';ctx.lineWidth=4;ctx.beginPath();
     ctx.moveTo(x+S.dir*10,y-18);ctx.lineTo(x+S.dir*58,y-52);ctx.stroke();
     ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=1.5;ctx.beginPath();
     ctx.moveTo(x+S.dir*58,y-52);ctx.lineTo(x+S.dir*72,y+16);ctx.stroke();
     if(S.fishState.phase==='bite'){ctx.font='900 44px Georgia';ctx.textAlign='center';
       ctx.fillStyle='#ffdf3d';ctx.strokeStyle='#7a4a00';ctx.lineWidth=5;
       ctx.strokeText('!',x+S.dir*72,y-14+Math.sin(S.t*18)*4);ctx.fillText('!',x+S.dir*72,y-14+Math.sin(S.t*18)*4)}}}});
 drawables.sort((a,b)=>a.y-b.y).forEach(d=>d.f());
 // lanterns glowing
 for(const L of lanternSpots){if(L.got)continue;const x=L.x-cam.x,y=L.y-cam.y+Math.sin(S.t*2+L.i)*5;
  if(x<-80||y<-80||x>W+80||y>H+80)continue;
  const g=ctx.createRadialGradient(x,y,2,x,y,58);g.addColorStop(0,'rgba(255,210,100,.85)');
  g.addColorStop(1,'rgba(255,180,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,58,0,7);ctx.fill();
  ctx.fillStyle='#ff9d2e';rr2(x-11,y-15,22,30,10);ctx.fill();
  ctx.fillStyle='#ffe9a8';rr2(x-6,y-10,12,20,6);ctx.fill();
  ctx.strokeStyle='#8a4a12';ctx.lineWidth=2;rr2(x-11,y-15,22,30,10);ctx.stroke()}
 // quest marker
 if(S.mode==='play'&&S.quest<QUESTS.length&&!S.ending){
  const tg=QUESTS[S.quest].target(),x=tg.x-cam.x,y=tg.y-cam.y-92+Math.sin(S.t*4)*7;
  ctx.fillStyle='#ffdf3d';ctx.strokeStyle='#8a5a00';ctx.lineWidth=3;
  ctx.beginPath();ctx.moveTo(x,y+26);ctx.lineTo(x-15,y);ctx.lineTo(x+15,y);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.font='900 22px Georgia';ctx.textAlign='center';ctx.fillStyle='#6b4300';ctx.fillText('!',x,y+2)}
 // zone name
 const zone=zones.find(z=>dist({x:S.px,y:S.py},z)<z.r);
 // day tint + weather
 const night=1-dl;
 if(night>0.05){ctx.fillStyle=`rgba(16,24,64,${night*0.52})`;ctx.fillRect(0,0,W,H)}
 if(S.weather==='mendung'){ctx.fillStyle='rgba(70,85,95,.22)';ctx.fillRect(0,0,W,H)}
 const hNow=6+S.day*17;
 if(hNow>16.5&&hNow<19.5){ctx.fillStyle='rgba(255,120,50,.16)';ctx.fillRect(0,0,W,H)}
 if(S.rain>0.03){ctx.strokeStyle=`rgba(190,220,255,${S.rain*.65})`;ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<190*S.rain;i++){const x=((i*97+S.t*420)%(W+80))-40,y=((i*61+S.t*900)%(H+60))-30;
   ctx.moveTo(x,y);ctx.lineTo(x-7,y+22)}ctx.stroke();
  ctx.strokeStyle=`rgba(255,255,255,${S.rain*.35})`;ctx.lineWidth=1.5;
  for(let i=0;i<26;i++){const x=(i*211)%W,y=(i*149)%H,r=((S.t*38+i*17)%20);
   ctx.beginPath();ctx.ellipse(x,y,r,r*.35,0,0,7);ctx.stroke()}}
 if(night>0.45){for(let i=0;i<44;i++){const x=(i*173+Math.sin(S.t+i)*36)%W,y=(i*113+Math.cos(S.t*.7+i)*26)%H;
   ctx.fillStyle=`rgba(255,240,150,${.35+.45*Math.abs(Math.sin(S.t*2+i))})`;
   ctx.beginPath();ctx.arc(x,y,2.6,0,7);ctx.fill()}}
 // vignette
 const vg=ctx.createRadialGradient(W/2,H/2,H*.42,W/2,H/2,H*.95);
 vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(10,20,12,.38)');
 ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
 if(S.mode==='play'||S.ending)drawHUD(zone);
 if(S.mode==='title')drawTitle();
 if(S.ending)drawEnding();
}
function panel(x,y,w,h){ctx.fillStyle='rgba(18,32,22,.82)';rr2(x,y,w,h,14);ctx.fill();
 ctx.strokeStyle='rgba(255,220,150,.55)';ctx.lineWidth=2;rr2(x,y,w,h,14);ctx.stroke()}
function drawHUD(zone){
 panel(18,16,330,104);
 ctx.textAlign='left';ctx.fillStyle='#ffe9b8';ctx.font='700 21px Georgia';
 ctx.fillText('🕐 '+clockStr()+'  ·  '+(S.weather==='hujan'?'🌧 Hujan':S.weather==='mendung'?'☁ Mendung':'☀ Cerah'),36,48);
 ctx.font='16px Georgia';ctx.fillStyle='#e8f3e2';
 ctx.fillText('🪙 '+S.coins+' koin    🏮 '+S.lanterns+'/12 lentera    ⭐ '+S.score,36,76);
 ctx.fillStyle='rgba(255,255,255,.25)';rr2(36,90,180,11,5);ctx.fill();
 ctx.fillStyle=S.stamina>25?'#7ed957':'#e74c3c';rr2(36,90,180*S.stamina/100,11,5);ctx.fill();
 ctx.fillStyle='#cfe8c8';ctx.font='13px Georgia';ctx.fillText('stamina',224,100);
 // quest tracker
 if(S.quest<QUESTS.length){const q=QUESTS[S.quest];panel(18,132,360,86);
  ctx.fillStyle='#ffdf3d';ctx.font='700 18px Georgia';ctx.fillText('◆ '+q.title,36,160);
  ctx.fillStyle='#f2f7ee';ctx.font='15px Georgia';
  wrapText(q.desc,36,184,326,19)}
 // inventory
 const items=[];if(S.inv.paket)items.push('📦 paket');if(S.inv.cabai)items.push('🌶 '+S.inv.cabai);
 if(S.inv.bambu)items.push('🎋 '+S.inv.bambu);if(S.inv.ikan)items.push('🐟 '+S.inv.ikan);
 if(S.inv.ikanMas)items.push('✨🐠 ikan mas');
 if(items.length){panel(18,H-64,300,46);ctx.fillStyle='#ffe9b8';ctx.font='17px Georgia';
  ctx.fillText('Tas: '+items.join('   '),36,H-35)}
 // controls hint
 ctx.textAlign='right';ctx.fillStyle='rgba(255,255,255,.85)';ctx.font='14px Georgia';
 ctx.fillText('WASD jalan · Shift lari · E interaksi · F foto · M suara · P jeda',W-20,H-18);
 if(zone){ctx.textAlign='center';ctx.font='italic 700 24px Georgia';
  ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillText('— '+zone.name+' —',W/2+2,44);
  ctx.fillStyle='#fff6da';ctx.fillText('— '+zone.name+' —',W/2,42)}
 drawMinimap();
 // interact prompt
 const n=nearNPC();
 let prompt=null;
 if(S.fishState)prompt=S.fishState.phase==='bite'?'TEKAN E SEKARANG!':'Menunggu ikan...';
 else if(n)prompt='E — bicara dengan '+n.name;
 else if(fishSpots.some(f=>dist({x:S.px,y:S.py},f)<95))prompt='E — mancing di sini';
 else if(farmPlots.some(p=>dist({x:S.px,y:S.py},p)<52))prompt='E — panen / siram cabai';
 else if(lanternSpots.some(L=>!L.got&&dist({x:S.px,y:S.py},L)<55))prompt='E — ambil lentera kenangan';
 if(prompt&&!S.dialog){ctx.textAlign='center';ctx.font='700 19px Georgia';
  const w=ctx.measureText(prompt).width+36;panel(W/2-w/2,H-118,w,40);
  ctx.fillStyle='#ffe9b8';ctx.fillText(prompt,W/2,H-92)}
 if(S.dialog){panel(190,H-168,900,104);ctx.textAlign='left';
  ctx.fillStyle='#ffdf3d';ctx.font='700 20px Georgia';ctx.fillText(S.dialog.name,222,H-132);
  ctx.fillStyle='#ffffff';ctx.font='20px Georgia';wrapText(S.dialog.text,222,H-100,836,26)}
 if(S.toast&&S.toastT>0){ctx.textAlign='center';ctx.font='700 20px Georgia';
  const w=Math.min(980,ctx.measureText(S.toast).width+44);
  ctx.globalAlpha=clamp(S.toastT,0,1);panel(W/2-w/2,66,w,44);
  ctx.fillStyle='#fff3d6';ctx.fillText(S.toast,W/2,95);ctx.globalAlpha=1}
}
function wrapText(text,x,y,maxW,lh){const words=text.split(' ');let line='',yy=y;
 for(const wd of words){const test=line?line+' '+wd:wd;
  if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,yy);line=wd;yy+=lh}else line=test}
 ctx.fillText(line,x,yy)}
function drawMinimap(){
 const mw=210,mh=154,x0=W-mw-18,y0=16,sx=mw/WORLD.w,sy=mh/WORLD.h;
 panel(x0-6,y0-6,mw+12,mh+12);
 ctx.save();rr2(x0,y0,mw,mh,10);ctx.clip();
 ctx.fillStyle='#4d8a42';ctx.fillRect(x0,y0,mw,mh);
 ctx.fillStyle='#a5cc55';ctx.fillRect(x0+120*sx,y0+1000*sy,850*sx,680*sy);
 ctx.strokeStyle='#63c3d9';ctx.lineWidth=7;ctx.beginPath();
 for(let y=0;y<=WORLD.h;y+=120){const x=x0+riverX(y)*sx;y?ctx.lineTo(x,y0+y*sy):ctx.moveTo(x,y0)}ctx.stroke();
 ctx.fillStyle='#2c6e35';ctx.fillRect(x0+1800*sx,y0,mw-1800*sx,900*sy);
 for(const b of buildings){ctx.fillStyle='#d9a441';ctx.fillRect(x0+b.x*sx-3,y0+b.y*sy-3,7,7)}
 for(const L of lanternSpots)if(!L.got){ctx.fillStyle='#ffdf3d';
  ctx.beginPath();ctx.arc(x0+L.x*sx,y0+L.y*sy,3.4,0,7);ctx.fill()}
 for(const n of npcs){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x0+n.x*sx,y0+n.y*sy,2.6,0,7);ctx.fill()}
 if(S.quest<QUESTS.length){const tg=QUESTS[S.quest].target();
  ctx.fillStyle='#ffdf3d';ctx.strokeStyle='#8a5a00';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(x0+tg.x*sx,y0+tg.y*sy,7+Math.sin(S.t*5)*2,0,7);ctx.fill();ctx.stroke()}
 ctx.fillStyle='#ff5a3c';ctx.strokeStyle='#fff';ctx.lineWidth=2.5;
 ctx.beginPath();ctx.arc(x0+S.px*sx,y0+S.py*sy,6,0,7);ctx.fill();ctx.stroke();
 ctx.restore();
 ctx.textAlign='center';ctx.fillStyle='#ffe9b8';ctx.font='700 13px Georgia';
 ctx.fillText('LEMBAH HUJAN',x0+mw/2,y0+mh-7)}
function drawTitle(){
 const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(20,50,34,.25)');
 g.addColorStop(.62,'rgba(12,30,20,.55)');g.addColorStop(1,'rgba(8,22,14,.88)');
 ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 ctx.textAlign='center';
 ctx.font='italic 24px Georgia';ctx.fillStyle='#cfe8c8';
 ctx.fillText('sebuah hari di kampung lembah...',W/2,120);
 ctx.font='900 92px Georgia';ctx.fillStyle='rgba(0,0,0,.45)';ctx.fillText('KAMPUNG TERBUKA',W/2+4,214);
 const tg=ctx.createLinearGradient(0,130,0,220);tg.addColorStop(0,'#fff6da');tg.addColorStop(1,'#f2b64f');
 ctx.fillStyle=tg;ctx.fillText('KAMPUNG TERBUKA',W/2,210);
 ctx.font='italic 700 34px Georgia';ctx.fillStyle='#ffe9b8';
 ctx.fillText('— Satu Hari di Lembah Hujan —',W/2,262);
 ctx.font='20px Georgia';ctx.fillStyle='#eef7e8';
 ctx.fillText('Jelajahi sawah, sungai, pasar & hutan bambu. Bantu 8 warga, kumpulkan 12 lentera kenangan,',W/2,322);
 ctx.fillText('dan rayakan Festival Lentera saat malam tiba.',W/2,352);
 const feats=['🌾 Sawah & kebun','🎣 Mancing ikan mas hujan','🏮 12 lentera','👥 8 warga hidup','🌧 Cuaca & siklus hari'];
 ctx.font='700 17px Georgia';
 feats.forEach((f,i)=>{const x=W/2+(i-2)*232;panel(x-106,392,212,44);
  ctx.fillStyle='#ffe9b8';ctx.fillText(f,x,420)});
 const pulse=1+Math.sin(S.t*3.4)*0.03;
 ctx.save();ctx.translate(W/2,540);ctx.scale(pulse,pulse);
 ctx.fillStyle='#e07b24';rr2(-210,-36,420,72,36);ctx.fill();
 ctx.strokeStyle='#ffe9b8';ctx.lineWidth=3;rr2(-210,-36,420,72,36);ctx.stroke();
 ctx.fillStyle='#fff';ctx.font='900 30px Georgia';ctx.fillText('▶  MULAI HARI INI',0,11);ctx.restore();
 ctx.font='17px Georgia';ctx.fillStyle='#d8ecd2';
 ctx.fillText('WASD / panah untuk jalan · Shift lari · E interaksi · F foto · sentuh juga bisa',W/2,632);
 ctx.fillText('Enter atau klik untuk mulai',W/2,662)}
function drawEnding(){
 ctx.fillStyle='rgba(10,16,40,.55)';ctx.fillRect(0,0,W,H);
 // rising festival lanterns
 for(let i=0;i<36;i++){const x=(i*149+Math.sin(S.t+i)*30)%W;
  const y=H-((S.t*34+i*67)%(H+120))+60;
  const g=ctx.createRadialGradient(x,y,2,x,y,44);g.addColorStop(0,'rgba(255,215,120,.95)');
  g.addColorStop(1,'rgba(255,170,60,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,44,0,7);ctx.fill();
  ctx.fillStyle='#ff9d2e';rr2(x-10,y-14,20,28,9);ctx.fill();
  ctx.fillStyle='#ffe9a8';rr2(x-5,y-9,10,18,5);ctx.fill()}
 panel(340,96,600,470);
 ctx.textAlign='center';ctx.fillStyle='#ffdf3d';ctx.font='900 52px Georgia';
 ctx.fillText('🏮 FESTIVAL LENTERA 🏮',W/2,176);
 ctx.fillStyle='#fff6da';ctx.font='italic 22px Georgia';
 ctx.fillText('Malam di Lembah Hujan bercahaya karena kamu.',W/2,220);
 ctx.font='22px Georgia';ctx.fillStyle='#eef7e8';ctx.textAlign='left';
 const rows=[['Quest warga selesai',S.questDone.length+' / 5'],
  ['Lentera kenangan',S.lanterns+' / 12'],['Ikan tertangkap',S.fishCaught],
  ['Cabai dipanen',S.harvested],['Foto pemandangan',S.photos],['Koin terkumpul',S.coins]];
 rows.forEach((r,i)=>{ctx.fillText(r[0],470,282+i*40);
  ctx.textAlign='right';ctx.fillStyle='#ffe9b8';ctx.fillText(String(r[1]),810,282+i*40);
  ctx.textAlign='left';ctx.fillStyle='#eef7e8'});
 ctx.textAlign='center';ctx.fillStyle='#ffdf3d';ctx.font='900 40px Georgia';
 ctx.fillText('SKOR AKHIR  '+S.score,W/2,540);
 ctx.font='18px Georgia';ctx.fillStyle='#d8ecd2';
 ctx.fillText('Terima kasih sudah menjaga kampung ini. Muat ulang halaman untuk hari baru.',W/2,592)}

/* ---------- shot staging + loop ---------- */
const shot=new URLSearchParams(location.search).get('shot');
if(shot==='village'){S.mode='play';S.px=760;S.py=760;S.day=0.22;S.quest=0;S.inv.paket=1}
if(shot==='rain'){S.mode='play';S.px=1330;S.py=1020;S.day=0.45;S.weather='hujan';S.rain=1;S.quest=4;
 S.fishState={phase:'bite',t:99}}
if(shot==='night'){S.mode='play';S.px=1150;S.py=520;S.day=0.82;S.quest=5;S.questDone=[0,1,2,3,4];
 S.lanterns=9;S.coins=185;S.fishCaught=3;S.harvested=5;S.photos=4;S.score=1240;
 lanternSpots.slice(0,9).forEach(L=>L.got=true)}
if(shot==='market'){S.mode='play';S.px=640;S.py=660;S.day=0.18;S.quest=1;S.catFound=true}
let last=performance.now();
function frame(now){const dt=Math.min(0.05,(now-last)/1000);last=now;
 update(dt);render();requestAnimationFrame(frame)}
requestAnimationFrame(frame);
window.__kampung={S,npcs,interact,startDay,QUESTS};
