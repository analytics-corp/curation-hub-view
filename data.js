/* 모바일 편성 허브 — 데이터 읽기 + 구좌 위치 메타 (v3.6).
   화면은 옆 폴더 data/ 의 meta.json 을 먼저 읽고, 그 안의 files 가 가리키는 CSV를 읽는다. 매일 갱신은 데이터 파일만 바꾸며 코드는 고치지 않는다.
   파일 형식과 갱신 순서는 README.md "데이터 파일". 지금 들어 있는 파일은 가상 데이터(tests/make_mock_data.js 가 만듦) */
'use strict';
const APP={name:'모바일 편성 허브',tag:'편성 자원·실적·트래픽 일 단위 조회',version:'v3.6',build:'2026-12-22'};
const DATA_BASE='data/',CONTRACT='0.1';
const COLS={slots:['slot','name','tab','screen','seq','kind','repurchase_rate'],teams:['team','bu','cat'],mds:['md','team','cat'],
 daily_slot:['date','slot','sales','clicks','banners','total'],daily_team:['date','team','sales','profit'],daily_team_slot:['date','team','slot','banners'],
 traffic:['date','DAU','현대홈쇼핑','별도탭'],events:['event_id','slot','team','md','brand','title','start','end','sales','total','note']};

/* 데이터에서 만들어지는 값 (loadData 가 채운다)
   SLOTS 편성 구좌, AUTO_SLOTS 자동노출 영역, ORG [사업부, 팀 목록], DAILY 날짜마다 {slots, auto, team, pv}, BANNERS 전시 행사 */
let META={},SLOTS=[],AUTO_SLOTS=[],ORG=[],TEAMS=[],MDS=[],PV_TABS=[],DATES=[],NDAYS=0,LAST=0,DAILY=[],BANNERS=[],BRAND_LIST=[];

/* 날짜 유틸 */
const DAY=86400000,DOW=['일','월','화','수','목','금','토'];
const toISO=d=>d.toISOString().slice(0,10);
const fromISO=s=>new Date(s+'T00:00:00Z');
const dayIdx=iso=>Math.round((fromISO(iso)-fromISO(META.dataMin))/DAY);
const dowOf=i=>fromISO(DATES[i]).getUTCDay();

/* ---------- 구좌 위치 메타 ----------
   scr: 화면(home 홈 / tab 별도탭 / outlet 아울렛탭 / today 오늘혜택 / popup 팝업). 데이터(slots.csv)의 screen 이 있으면 그 값을 쓴다. h: 화면 안 세로 비중, img: img/ 폴더의 구좌 캡처(리포트 1번 시트 셀 메모 이미지, 2026-10-26 Master 재업로드 고화질 PNG).
   box: 캡처 안 구좌 영역 [왼쪽, 위, 너비, 높이] (%). 캡처에 그려진 빨간 점선을 픽셀 분석으로 측정한 값. desc: 구좌 설명. 순서는 SLOTS/AUTO_SLOTS의 seq(전시 순번)를 따른다. */
const SCREENS=[['home','홈'],['tab','별도탭'],['outlet','아울렛탭'],['today','오늘혜택'],['popup','팝업']];
const LAYOUT={
 home_banner_2:{scr:'home',h:1.3,img:'home_banner_2.png',box:[1.6,8.9,96.7,11.8],desc:'홈 최상단, 메뉴 바로 아래 가로 띠 형태. 하루 1~3개 배너가 교대로 노출'},
 home_banner:{scr:'home',h:4,img:'home_banner.png',box:[1.7,15.2,96.6,49.4],desc:'홈 상단 대형 롤링 배너. 편성 구좌 중 노출량이 가장 크고 배너 수가 많음'},
 home_onair:{scr:'home',h:2.4,desc:'현재 방송 중인 TV 상품. 시스템 자동 노출'},
 home_tvplus:{scr:'home',h:1.4,desc:'TV+ 방송 상품. 시스템 자동 노출'},
 home_eventicon:{scr:'home',h:1.5,img:'home_eventicon.png',box:[1.6,26.0,96.7,15.0],desc:'원형 아이콘 메뉴 1번째 줄. 기획전·이벤트 진입 아이콘'},
 home_eventicon_2:{scr:'home',h:1.5,img:'home_eventicon.png',box:[1.6,41.0,96.7,15.0],desc:'원형 아이콘 메뉴 2번째 줄'},
 home_show:{scr:'home',h:2,desc:'쇼핑라이브 방송 상품. 시스템 자동 노출'},
 home_mditem_not_auto:{scr:'home',h:2.6,img:'home_mditem_not_auto.png',box:[1.8,14.9,96.5,73.2],desc:'MD가 직접 고른 혜택 상품 묶음. 상품 단위 편성'},
 home_timespecial_2:{scr:'home',h:1.8,img:'home_timespecial_2.png',box:[1.8,21.5,96.5,45.9],desc:'하루 1개 상품 타임딜'},
 home_spex:{scr:'home',h:2,img:'home_spex.png',box:[1.7,10.1,96.5,55.1],desc:'오늘의 대표 기획전 1건'},
 home_shorts:{scr:'home',h:2.4,img:'home_shorts.png',box:[1.6,11.5,96.7,78.6],desc:'30초 숏폼 영상 묶음. 영상 단위 편성'},
 home_pgm_new:{scr:'home',h:1.6,desc:'대표 프로그램 커뮤니티. 시스템 자동 노출'},
 home_spex_3:{scr:'home',h:2,img:'home_spex_3.png',box:[1.8,18.5,96.5,77.8],desc:'주목 기획전 묶음(가로 스크롤)'},
 home_brand:{scr:'home',h:2,img:'home_brand.png',box:[1.7,10.1,96.6,44.5],desc:'월간 신상품 브랜드 묶음'},
 home_ad:{scr:'home',h:2,img:'home_ad.png',box:[1.8,57.8,96.5,34.5],desc:'추천 상품 1건'},
 home_themeSpex:{scr:'home',h:2,img:'home_themeSpex.png',box:[1.6,11.4,96.7,51.3],desc:'단독 브랜드 기획전 묶음'},
 home_spex_2:{scr:'home',h:2,img:'home_spex_2.png',box:[1.7,14.9,96.6,71.4],desc:'MD 제안 기획전 묶음'},
 home_mditem_auto:{scr:'home',h:2.4,desc:'인기 급상승 상품. 시스템 자동 노출'},
 home_cateBest:{scr:'home',h:2.4,desc:'주문 집중 TV 상품. 시스템 자동 노출'},
 ad_mbl_main_pop:{scr:'popup',h:6,img:'ad_mbl_main_pop.png',box:[17.2,48.3,66.7,44.9],desc:'앱 진입 시 홈 위에 뜨는 팝업. 하루 1~3건'},
 I_tab:{scr:'tab',h:9,img:'I_tab.png',box:[26.1,9.8,18.8,8.2],desc:'홈 상단 메뉴에 붙는 브랜드 단독 탭. 탭 전체가 한 브랜드 행사'},
 '30_현대아울렛':{scr:'outlet',h:9,img:'outlet_tab.png',box:[37.1,11.4,27.8,6.4],desc:'현대아울렛 탭. 탭 전체가 아울렛 행사'},
 today_benefit:{scr:'today',h:9,img:'today_benefit.png',box:[36.6,84.6,26.4,9.0],desc:'하단 메뉴 오늘혜택. 하루 1건 혜택 행사'}
};

/* ---------- CSV 읽기와 검사 ---------- */
function parseCSV(text,name){
  const rows=[];let row=[],cell='',q=false;const s=text.replace(/^\ufeff/,'');
  for(let i=0;i<s.length;i++){const ch=s[i];
    if(q){if(ch==='"'){if(s[i+1]==='"'){cell+='"';i++;}else q=false;}else cell+=ch;}
    else if(ch==='"')q=true;
    else if(ch===','){row.push(cell);cell='';}
    else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&s[i+1]==='\n')i++;row.push(cell);cell='';if(row.length>1||row[0]!=='')rows.push(row);row=[];}
    else cell+=ch;}
  if(q)throw new Error(name+': 파일이 중간에 끊겼습니다');
  if(cell!==''||row.length){row.push(cell);rows.push(row);}
  const head=rows.shift()||[];const miss=COLS[name].filter(c=>!head.includes(c));
  if(miss.length)throw new Error(name+': 필요한 열이 없습니다('+miss.join(', ')+')');
  rows.forEach((r,i)=>{if(r.length!==head.length)throw new Error(`${name}: ${i+2}행의 열 수가 다릅니다`);});
  return {head,rows:rows.map(r=>{const o={};head.forEach((h,k)=>{o[h]=r[k];});return o;})};
}
function loadData(meta,files){
  const isDay=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||'')&&!isNaN(Date.parse(s));const die=m=>{throw new Error(m);};
  if(!meta||meta.contract_version!==CONTRACT)die(`데이터 형식 버전이 다릅니다(화면 ${CONTRACT}, 데이터 ${meta&&meta.contract_version})`);
  if(typeof meta.mock!=='boolean')die('meta.json: mock 값(true/false)이 없습니다');
  if(!isDay(meta.data_min)||!isDay(meta.data_max)||meta.data_min>meta.data_max||meta.base_date!==meta.data_max)die('meta.json: 데이터 범위 또는 기준일이 올바르지 않습니다');
  const T={},H={};Object.keys(COLS).forEach(k=>{const p=parseCSV(files[k],k);T[k]=p.rows;H[k]=p.head;if(!meta.rows||meta.rows[k]!==p.rows.length)die(`${k}: 건수가 맞지 않습니다(예정 ${meta.rows&&meta.rows[k]}, 실제 ${p.rows.length})`);});
  const num=(v,w)=>{const x=v===''?0:Number(v);if(!Number.isFinite(x))die(`${w}: 숫자가 아닌 값(${v})`);return x;};const opt=(v,w)=>v===''?null:num(v,w);
  META={baseDate:meta.data_max,dataMin:meta.data_min,dataMax:meta.data_max,mock:meta.mock,dataKind:meta.mock?'가상 데이터':'실데이터',pipeline:meta.pipeline_version||'-'};
  NDAYS=Math.round((fromISO(META.dataMax)-fromISO(META.dataMin))/DAY)+1;LAST=NDAYS-1;if(NDAYS<8)die('meta.json: 데이터가 8일보다 짧습니다(전주 같은 요일과 비교할 수 없음)');
  DATES=Array.from({length:NDAYS},(_,i)=>toISO(new Date(fromISO(META.dataMin).getTime()+i*DAY)));
  const day=(s,w)=>{if(!isDay(s)||s<META.dataMin||s>META.dataMax)die(`${w}: 기간 밖 날짜 ${s}`);return dayIdx(s);};
  const uniq=(m,k,w)=>{if(m.has(k))die(`${w}: 중복 ${k}`);};const need=(m,k,w)=>m.has(k)?m.get(k):die(`${w}: 목록에 없는 값 ${k}`);
  /* 목록 */
  const slotBy=new Map(),teamBy=new Map(),mdBy=new Map();SLOTS=[];AUTO_SLOTS=[];TEAMS=[];MDS=[];ORG=[];
  T.slots.forEach(r=>{uniq(slotBy,r.slot,'slots');if(!SCREENS.some(s=>s[0]===r.screen))die(`slots: 모르는 화면 값 ${r.screen}(${r.slot})`);if(r.kind!=='편성'&&r.kind!=='자동노출')die(`slots: 모르는 구분 ${r.kind}(${r.slot})`);
    const auto=r.kind==='자동노출',list=auto?AUTO_SLOTS:SLOTS,s={code:r.slot,name:r.name,tab:r.tab,seq:/^\d+$/.test(r.seq)?+r.seq:'-',rb:opt(r.repurchase_rate,'slots')};
    slotBy.set(r.slot,{s,auto,i:list.length});list.push(s);LAYOUT[r.slot]=Object.assign({},LAYOUT[r.slot],{scr:r.screen});});
  if(!SLOTS.length)die('slots: 편성 구좌가 없습니다');
  T.teams.forEach(r=>{uniq(teamBy,r.team,'teams');const t={id:TEAMS.length,name:r.team,bu:r.bu,cat:r.cat};teamBy.set(r.team,t);TEAMS.push(t);let g=ORG.find(o=>o[0]===r.bu);if(!g)ORG.push(g=[r.bu,[]]);g[1].push(t);});
  T.mds.forEach(r=>{uniq(mdBy,r.md,'mds');const m={code:r.md,team:r.team,bu:need(teamBy,r.team,'mds').bu,cat:r.cat};mdBy.set(r.md,m);MDS.push(m);});
  /* 일별: 행이 없는 구좌·팀은 0, 클릭·트래픽 빈 칸은 결측(null) */
  PV_TABS=H.traffic.filter(h=>h!=='date');const none=()=>({sales:0,clk:null,bn:0,tot:0});
  DAILY=DATES.map(date=>({date,slots:SLOTS.map(none),auto:AUTO_SLOTS.map(none),team:TEAMS.map(()=>({cnt:SLOTS.map(()=>0),sales:0,profit:0})),pv:PV_TABS.map(()=>null)}));
  const seen=new Set(),days=new Set();const once=k=>{if(seen.has(k))die('같은 행이 두 번 있습니다 '+k);seen.add(k);};
  T.daily_slot.forEach(r=>{const d=day(r.date,'daily_slot'),q=need(slotBy,r.slot,'daily_slot'),w='daily_slot '+r.date+' '+r.slot;once(w);days.add(d);
    (q.auto?DAILY[d].auto:DAILY[d].slots)[q.i]={sales:num(r.sales,w),clk:opt(r.clicks,w),bn:num(r.banners,w),tot:num(r.total,w)};});
  const gap=DATES.filter((_,i)=>!days.has(i));if(gap.length)die(`daily_slot: 실적이 없는 날짜 ${gap.length}일(${gap.slice(0,3).join(', ')}${gap.length>3?' 등':''})`);
  T.daily_team.forEach(r=>{const w='daily_team '+r.date+' '+r.team;once(w);const x=DAILY[day(r.date,'daily_team')].team[need(teamBy,r.team,'daily_team').id];x.sales=num(r.sales,w);x.profit=num(r.profit,w);});
  T.daily_team_slot.forEach(r=>{const w='daily_team_slot '+r.date+' '+r.team+' '+r.slot;once(w);const q=need(slotBy,r.slot,'daily_team_slot');if(q.auto)return;DAILY[day(r.date,'daily_team_slot')].team[need(teamBy,r.team,'daily_team_slot').id].cnt[q.i]=num(r.banners,w);});
  T.traffic.forEach(r=>{once('traffic '+r.date);DAILY[day(r.date,'traffic')].pv=PV_TABS.map(t=>opt(r[t],'traffic '+r.date));});
  /* 전시 행사: 기간이 데이터 범위를 벗어난 부분은 잘라서 표시한다 */
  const ids=new Set();BANNERS=[];
  T.events.forEach(r=>{if(ids.has(r.event_id))die('events: 중복 '+r.event_id);ids.add(r.event_id);const end=r.end||META.dataMax;if(!isDay(r.start)||!isDay(end)||r.start>end)die('events: 날짜 오류 '+r.event_id);
    if(end<META.dataMin||r.start>META.dataMax)return;const q=need(slotBy,r.slot,'events');const t=need(teamBy,r.team,'events');if(!mdBy.has(r.md)){const m={code:r.md,team:r.team,bu:t.bu,cat:'-'};mdBy.set(r.md,m);MDS.push(m);}
    const b={id:+r.event_id||r.event_id,slot:q.s,team:r.team,bu:t.bu,md:r.md,brand:r.brand||'브랜드 미지정',title:r.title,start:Math.max(0,dayIdx(r.start)),end:Math.min(LAST,dayIdx(end)),sales:num(r.sales,'events'),tot:num(r.total,'events')};if(r.note)b.note=r.note;BANNERS.push(b);});
  BANNERS.sort((a,b)=>b.start-a.start||b.sales-a.sales);BRAND_LIST=[...new Set(BANNERS.map(b=>b.brand))].sort((a,b)=>a.localeCompare(b,'ko'));
}

/* ---------- 불러오기: 열 때마다 새 meta.json 을 받고, CSV는 바뀌었는지 서버에 확인한다 ---------- */
async function getFile(p){
  if(!/^[\w-]+(\/[\w-]+)*\.(json|csv)$/.test(p||''))throw new Error('meta.json: 파일 경로가 올바르지 않습니다');
  const r=await fetch(DATA_BASE+p,{cache:p==='meta.json'?'no-store':'no-cache'});if(!r.ok)throw new Error(`${p}: 서버 응답 ${r.status}`);return r.text();}
async function fetchData(){
  const emb=document.getElementById('embeddedData');if(emb&&emb.textContent.trim()){const d=JSON.parse(emb.textContent);return loadData(d.meta,d.files);}   /* 단일 파일판 */
  if(location.protocol==='file:')throw new Error('이 화면은 웹 주소로 열어야 합니다. 파일로 볼 때는 단일 파일판을 사용하세요.');
  let meta;try{meta=JSON.parse(await getFile('meta.json'));}catch(e){throw e instanceof SyntaxError?new Error('meta.json: 파일이 깨졌습니다'):e;}
  const ks=Object.keys(COLS),tx=await Promise.all(ks.map(k=>getFile(meta.files&&meta.files[k])));const files={};ks.forEach((k,i)=>{files[k]=tx[i];});loadData(meta,files);}
