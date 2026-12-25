/* 모바일 편성 허브 v3.7 — 상단 고정 틀: 메인 탭 그림, 화면 안 바로가기, 조건 요약, 데이터 기준, 즐겨찾기, 숫자에서 목록으로, 행사 상세 창 */
'use strict';
const $id=id=>document.getElementById(id);
const NA=t=>`<span class="na">${t}</span>`;   /* 빈 값은 0이나 - 대신 이유를 적는다 */
function load(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){return false;}}
const ICONS={home:'<rect x="3" y="3" width="14" height="4.500" rx="1.500"/><rect x="3" y="10" width="6" height="7" rx="1.500"/><rect x="11.500" y="10" width="5.500" height="7" rx="1.500"/>',slot:'<rect x="5.500" y="2.500" width="9" height="15" rx="2"/><path d="M5.500 7h9M9 15h2"/>',team:'<circle cx="8" cy="7" r="3"/><path d="M2.500 16.500c.500-3 2.700-4.500 5.500-4.500s5 1.500 5.500 4.500M13 4.300a3 3 0 0 1 0 5.400M15 12.400c1.500.700 2.300 2 2.500 4.100"/>',event:'<path d="M7 5h10M7 10h10M7 15h10M3 5h.01M3 10h.01M3 15h.01"/>',daily:'<rect x="3" y="4" width="14" height="13" rx="2"/><path d="M3 8h14M7 2.500v3M13 2.500v3"/>',guide:'<path d="M4 3.500h9a3 3 0 0 1 3 3v10H7a3 3 0 0 1-3-3zM7.500 7.500h5M7.500 10.500h5"/>'};
/* 화면 안 바로가기: 구역 id와 이름. 구역을 더하면 여기에 한 줄만 더한다. 숨은 구역은 버튼도 숨는다 */
const SECS={home:[['sec-kpi','핵심 지표'],['sec-info','3종 정보'],['sec-bars','구좌·영업팀'],['sec-trend','추이·증감'],['sec-bu','사업부'],['sec-best','BEST 5']],
 slot:[['sec-pos','위치와 결과'],['sec-map','효율 지도'],['sec-eff','구좌별 표'],['sec-wt','가중치·탭 PV']],team:[['sec-bal','자원 대비 매출'],['sec-tmap','효율 지도'],['sec-ttab','팀별 표']],
 event:[['eventTop','TOP 5'],['eventViz','한눈에 보기'],['eventListCard','행사 목록'],['mdListCard','MD 목록']],daily:[['sec-dchg','정보 변동'],['sec-dslot','구좌별'],['sec-draft','초안'],['sec-cycle','운영 사이클']],guide:[['sec-def','지표 정의'],['guideMore','구성·갱신']]};

/* ---------- 바로가기와 조건 요약 ---------- */
let pinned=false,spyT=0;
const secs=()=>SECS[state.view].filter(([id])=>!$id(id).hidden);
function filterText(){const s=SLOTS.find(x=>x.code===state.slot);return [state.preset?PRESETS[state.preset]:rangeLabel(periodRange()),state.md?'MD '+state.md:state.team,state.brand,s&&s.name,state.q.trim()&&'검색 '+state.q.trim()].filter(Boolean).join(' · ');}
function setPin(on){pinned=on;$id('filters').classList[on?'add':'remove']('pin');$id('fSum').setAttribute('aria-expanded',String(on));}
function spy(){const nav=$id('appNav'),f=$id('filters');if(!nav.getBoundingClientRect)return;
  const y=window.scrollY||0,h=window.innerWidth<=860?86:nav.getBoundingClientRect().height,L=secs();if(pinned&&(y<40||f.hidden))setPin(false);
  $id('fSum').hidden=f.hidden||!(pinned||f.getBoundingClientRect().bottom<h);
  let on=L[0]&&L[0][0];L.forEach(([id])=>{if($id(id).getBoundingClientRect().top<=h+40)on=id;});if(y>0&&window.innerHeight+y>=document.documentElement.scrollHeight-4)on=L[L.length-1][0];
  document.querySelectorAll('#anchors button').forEach(b=>{if(b.dataset.sec===on)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});}
/* 좁은 화면: 지금 보는 탭이 가로 스크롤 밖에 숨지 않게 */
function showCur(e){const a=e&&e.querySelector&&e.querySelector('[aria-current]');if(a&&e.scrollWidth>e.clientWidth)e.scrollLeft=a.offsetLeft-e.offsetLeft-40;}
function renderShell(){showCur(document.querySelector('.tabs'));$id('anchors').innerHTML=secs().map(([id,n])=>`<button type="button" data-sec="${id}">${n}</button>`).join('');$id('fSum').textContent=filterText();renderFavs();renderDetail();spy();}
/* 데이터 기준: 실데이터가 그저께 이전에 멈췄을 때만 노란색으로 알린다(가상 데이터는 날짜가 멈춰 있어 제외) */
function asOf(M,today){const lag=Math.round((fromISO(today)-fromISO(M.baseDate))/DAY),late=!M.mock&&lag>=2,at=/^\d{4}-(\d\d)-(\d\d)T(\d\d:\d\d)/.exec(M.builtAt||'');
  return {late,text:`실적 ${fmt.mmdd(M.baseDate)}까지`+(late?` · ${lag}일 전`:at?` · 갱신 ${at[1]}.${at[2]} ${at[3]}`:''),title:`실적 ${fmt.date(M.baseDate)}까지 · 전시 행사 ${fmt.cnt(BANNERS.length)}건 · 편성 구좌 ${SLOTS.length}개`};}

/* ---------- 즐겨찾기: 팀·MD·브랜드·구좌 조건만. 기간은 넣지 않아 보고 있던 기간에 적용된다 ---------- */
const FAV_KEY='hub-favs',FAV_MAX=8;let favs=load(FAV_KEY,[]);if(!Array.isArray(favs))favs=[];
const curFav=()=>({t:state.team,m:state.md,b:state.brand,s:state.slot}),favId=f=>[f.t,f.m,f.b,f.s].join('|');
const favOk=f=>!!f&&!!(f.t||f.m||f.b||f.s)&&(!f.t||TEAMS.some(x=>x.name===f.t))&&(!f.m||MDS.some(x=>x.code===f.m))&&(!f.b||BRAND_LIST.includes(f.b))&&(!f.s||SLOTS.some(x=>x.code===f.s));   /* 데이터에서 사라진 항목은 숨기기만 한다 */
const favName=f=>[f.t,f.m&&'MD '+f.m,f.b,f.s&&SLOTS.find(x=>x.code===f.s).name].filter(Boolean).join(' · ');
function renderFavs(){const c=curFav(),has=favs.some(f=>favId(f)===favId(c));
  $id('favs').innerHTML=`<button type="button" class="fsave" data-fsave="1"${!favOk(c)||has?' disabled':''}>☆ 지금 조건 즐겨찾기</button>`+favs.map((f,i)=>favOk(f)?`<span class="fav${favId(f)===favId(c)?' on':''}"><button type="button" data-fav="${i}">★ ${esc(favName(f))}</button><button type="button" data-fdel="${i}" aria-label="${esc(favName(f))} 즐겨찾기 빼기">×</button></span>`:'').join('')+
    (favs.some(favOk)?'':'<span class="hint">팀·MD·브랜드·구좌를 고른 뒤 저장하면 다음에 한 번에 적용합니다. 이 브라우저에만 저장됩니다.</span>');}
function favClick(d){if(d.fsave){const c=curFav();if(!favOk(c)||favs.some(f=>favId(f)===favId(c)))return;if(favs.length>=FAV_MAX){toast(`즐겨찾기는 ${FAV_MAX}개까지입니다. 하나를 빼고 다시 저장해 주세요`);return;}
    favs.push(c);toast(store(FAV_KEY,favs)?'즐겨찾기에 넣었습니다':'이 브라우저에서는 저장이 막혀 있어 창을 닫으면 사라집니다');renderFavs();return;}
  if(d.fdel!=null){favs.splice(+d.fdel,1);store(FAV_KEY,favs);renderFavs();return;}
  const f=favs[+d.fav];if(!f)return;state.team=f.t;state.md=f.m;state.brand=f.b;state.slot=f.s;state.limit=50;render();}

/* ---------- 요약 숫자를 누르면 그 내용을 보는 화면으로 ---------- */
function goFrom(v){const [view,x]=v.split(':');state.view=view;if(view==='slot'&&METRICS[x]){state.metric=x;state.pick='';}if(view==='event')state.moreE=true;render(true);window.scrollTo(0,0);if(x&&x.startsWith('sec-')){const e=$id(x);if(e.scrollIntoView)e.scrollIntoView();}}

/* ---------- 행사 상세 창 (링크 d=행사 번호). 행사 데이터는 행사 전체 기간의 합계라 조회 기간으로 자르지 않는다 ---------- */
/* 이전·다음 순서: 전체 목록을 펴 두었으면 그 표의 정렬, 아니면 구좌 유입 실적이 큰 순 */
const evSort=l=>{const tb=state.view==='event'&&state.moreE,f=SORTS[tb?state.sort.key:'sales']||SORTS.sales,d=tb?state.sort.dir:-1;return l.slice().sort((a,b)=>f(a,b)*d);};
function detailData(id){const b=BANNERS.find(x=>String(x.id)===String(id));if(!b)return null;const r=periodRange(),out=b.start>r.b||b.end<r.a;
  const peers=(out?BANNERS:bannersIn(r)).filter(x=>x.slot.code===b.slot.code),full=peers.filter(x=>!x.cut),days=x=>x.end-x.start+1,S=(l,f)=>l.reduce((a,x)=>a+f(x),0);
  return {b,out,n:peers.length,rank:peers.filter(x=>x.sales>b.sales).length+1,days:days(b),avgSales:S(peers,x=>x.sales)/peers.length,avgTot:S(peers,x=>x.tot)/peers.length,day:b.cut?null:b.sales/days(b),avgDay:full.length?S(full,x=>x.sales)/S(full,days):null,ratio:b.tot>0?b.sales/b.tot:null,avgRatio:S(peers,x=>x.tot)>0?S(peers,x=>x.sales)/S(peers,x=>x.tot):null};}
function renderDetail(){const m=$id('evModal'),D=state.detail?detailData(state.detail):null;m.hidden=!D;document.body.classList[D?'add':'remove']('lock');if(!D)return;
  const b=D.b,L=evSort(filtered(periodRange())),i=L.findIndex(x=>x.id===b.id);$id('emCrumb').textContent=screenName(b.slot.code)+' 화면 · '+b.slot.name;$id('emTitle').textContent=b.title;$id('emPos').textContent=i>=0?`${i+1} / ${L.length}`:'';
  [['emPrev',i>0?L[i-1]:null],['emNext',i>=0?L[i+1]:null]].forEach(([k,x])=>{$id(k).disabled=!x;$id(k).dataset.eid=x?x.id:'';});
  const bar=(v,mx,c)=>`<span class="trk"><i class="${c}" style="width:${mx>0?(Math.max(0,v||0)/mx*100).toFixed(1):0}%"></i></span>`;
  const row=(n,v,avg,f,none)=>{const mx=Math.max(v||0,avg||0);return `<div class="cm-row"><span>${n}</span><span class="v">${v==null?NA(none):f(v)}</span><span class="bars">${bar(v,mx,'')}${bar(avg,mx,'p')}</span><span class="d">구좌 평균 ${avg==null?'없음':f(avg)}</span></div>`;};
  $id('emBody').innerHTML=`<div class="cm-grid"><div><div class="cm-shot">${shotImg(b.slot.code)}</div><p class="cm-cap">구좌 위치 예시이며 이 행사의 소재가 아닙니다</p><button type="button" class="golink" data-emslot="${esc(b.slot.code)}">구좌별 현황에서 보기 ›</button></div><div>
    <div class="cm-info"><span class="chip">${fmt.date(DATES[b.start])} ~ ${fmt.date(DATES[b.end])}${b.cut?' (데이터가 있는 날짜만)':''}</span><span class="chip">${esc(b.team)} · MD ${esc(b.md)}</span><span class="chip">${esc(b.brand)}</span>${b.note?`<span class="chip">${esc(b.note)}</span>`:''}</div>
    <h3 class="cm-t">같은 구좌와 비교<small>회색 = ${esc(b.slot.name)}에서 ${D.out?'전체 기간':esc(periodWord())}에 진행한 행사 ${fmt.cnt(D.n)}건의 평균</small></h3>
    ${row('구좌 유입 실적',b.sales,D.avgSales,fmt.money)}${row('하루 평균 유입',D.day,D.avgDay,fmt.money,'행사 일부가 데이터 밖')}${row('전체 실적',b.tot,D.avgTot,fmt.money)}${row('구좌 매출 비중',D.ratio,D.avgRatio,v=>fmt.pct(v),'전체 실적 0 이하')}
    <p class="cm-note">${D.out?'조회 기간 밖의 행사입니다. ':''}구좌 유입 실적은 이 구좌 행사 ${fmt.cnt(D.n)}건 중 ${D.rank}번째로 큽니다. 값은 행사 전체 기간(${D.days}일)의 합계이며 조회 기간으로 자르지 않습니다.</p>
    <div class="cm-links"><button type="button" class="btn small" data-act="t:${esc(b.team)}">${esc(b.team)} 행사 목록</button><button type="button" class="btn small" data-act="m:${esc(b.md)}">MD ${esc(b.md)} 행사 목록</button><button type="button" class="btn small" data-act="b:${esc(b.brand)}">${esc(b.brand)} 행사 목록</button></div></div></div>`;}
let backTo=null;
function openDetail(id,push){if(!state.detail)backTo=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.act:null;state.detail=String(id);renderDetail();writeHash(!!push);const b=$id('emBox');if(b.focus)b.focus();}
function closeDetail(){if(!state.detail)return;state.detail='';renderDetail();writeHash(false);const e=backTo&&[...document.querySelectorAll('[data-act]')].find(x=>x.dataset.act===backTo);if(e&&e.focus)e.focus();backTo=null;}

function initShell(){
  document.querySelectorAll('.tw').forEach(e=>{e.tabIndex=0;});   /* 가로로 긴 표를 키보드로도 넘길 수 있게 */
  document.querySelectorAll('.tabs button[data-view]').forEach(b=>{const n=TAB_NAMES[b.dataset.view];b.innerHTML=`<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[b.dataset.view]}</svg><span>${n}</span>`;});
  const a=asOf(META,new Date(Date.now()+9*3600000).toISOString().slice(0,10)),e=$id('asOf');e.textContent=a.text;e.title=a.title;if(a.late)e.classList.add('late');
  const hit=(id,sel,fn)=>$id(id).addEventListener('click',ev=>{const t=ev.target.closest(sel);if(t)fn(t.dataset,t);});
  $id('brandHome').addEventListener('click',()=>{state.view='home';render(true);window.scrollTo(0,0);});
  hit('anchors','[data-sec]',d=>$id(d.sec).scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  $id('fSum').addEventListener('click',()=>{setPin(!pinned);spy();});hit('favs','button',favClick);hit('kpis','[data-kgo]',d=>goFrom(d.kgo));
  hit('evModal','[data-mclose]',closeDetail);hit('evModal','[data-emslot]',d=>{state.detail='';state.pick=d.emslot;state.scr='all';state.view='slot';render(true);window.scrollTo(0,0);});
  ['emPrev','emNext'].forEach(k=>$id(k).addEventListener('click',()=>{const x=$id(k).dataset.eid;if(x)openDetail(x,false);}));$id('emCopy').addEventListener('click',copyLink);
  window.addEventListener('keydown',ev=>{if(!state.detail)return;if(ev.key==='Escape'){closeDetail();return;}
    if(ev.key==='Tab'){const f=[...$id('emBox').querySelectorAll('button:not(:disabled)')],p=f[0],q=f[f.length-1],on=document.activeElement;if(ev.shiftKey&&(on===p||on===$id('emBox'))){ev.preventDefault();q.focus();}else if(!ev.shiftKey&&on===q){ev.preventDefault();p.focus();}}});
  window.addEventListener('scroll',()=>{if(spyT)return;spyT=1;requestAnimationFrame(()=>{spyT=0;spy();});},{passive:true});}
