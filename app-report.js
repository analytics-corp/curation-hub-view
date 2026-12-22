/* 모바일 편성 허브 v3 — 편성 데일리 리포트, 공통 동작(act), 초기화 */
'use strict';
V.daily=function(){
  const L=LAST,d1={a:L,b:L},d0={a:L-1,b:L-1},w={a:L-7,b:L-7};const s1=aggSlots(d1),s0=aggSlots(d0),sw=aggSlots(w);const t1=aggTeams(d1,s1.weights),t0=aggTeams(d0,s1.weights),tw=aggTeams(w,s1.weights);
  const tr1=aggTraffic(d1),tr0=aggTraffic(d0),trw=aggTraffic(w);const clk=a=>a.rows.reduce((x,y)=>x+(y.clk||0),0);const bn=a=>a.rows.reduce((x,y)=>x+y.bn,0);
  const ended=BANNERS.filter(b=>b.end===L).length,started=BANNERS.filter(b=>b.start===L).length;
  document.getElementById('dailyHead').innerHTML=`<h3>${fmt.date(META.baseDate)} (${DOW[dowOf(LAST)]}) 편성 데일리 리포트</h3><div class="desc">산출 익일 06:30 · 입력 배너 ${fmt.cnt(bn(s1))}개 · 기준일 시작 행사 ${fmt.cnt(started)}건 · 종료 행사 ${fmt.cnt(ended)}건 · 활동 팀 ${t1.n}개</div>`;
  const back=f=>{const o=[];for(let i=Math.max(0,L-13);i<=L;i++)o.push(f(DAILY[i],i));return o;},pv=(t,n)=>pvAvg(t,n);
  const rows=[['편성 자원','편성 사용량 (가중치 반영)',t1.W,t0.W,tw.W,'cnt',x=>sUsage(x,s1.weights)],['편성 자원','운영 배너수',bn(s1),bn(s0),bn(sw),'cnt',x=>x.slots.reduce((a,y)=>a+y.bn,0)],['편성 자원','활동 팀 수',t1.n,t0.n,tw.n,'cnt',x=>x.team.filter(t=>t.cnt.some(c=>c>0)).length],['실적','편성 구좌 발생 매출',s1.S,s0.S,sw.S,'money',sSales],['실적','전체 실적 (편성 구좌 상품)',s1.T,s0.T,sw.T,'money',sTot],['실적','구좌 매출 비중',s1.S/s1.T,s0.S/s0.T,sw.S/sw.T,'pct',x=>sSales(x)/sTot(x)],['트래픽','편성 구좌 클릭수',clk(s1),clk(s0),clk(sw),'cnt',sClk],...[['DAU','DAU'],['현대홈쇼핑 탭 PV','현대홈쇼핑'],['별도탭 PV','별도탭']].map(([a,n])=>['트래픽',a,pv(tr1,n),pv(tr0,n),pv(trw,n),'cnt',x=>pvDay(x,n)])];
  const f=(v,k)=>k==='money'?fmt.money(v):k==='pct'?fmt.pct(v):fmt.cnt(v);
  document.getElementById('dailyTable').innerHTML=`<thead><tr><th>정보</th><th>지표</th><th class="num">기준일</th><th class="num">전일</th><th class="num">전일 대비</th><th class="num">전주 동요일</th><th class="num">전주 대비</th><th class="num">최근 14일</th></tr></thead><tbody>${rows.map(([g,n,c,p,q,k,fn])=>`<tr>${td(g)}${td(n)}${td(f(c,k),1)}${td(f(p,k),1)}${td(deltaHTML(c,p,k==='money'?'money':k==='pct'?'pct':'cnt'),1)}${td(f(q,k),1)}${td(deltaHTML(c,q,k==='money'?'money':k==='pct'?'pct':'cnt'),1)}${td(miniCols(back(fn)),1)}</tr>`).join('')}</tbody>`;
  /* 구좌별 전일 대비 */
  const sd=s1.rows.map(x=>{const y=s0.byCode.get(x.slot.code);return {x,y,g:y.sales?(x.sales-y.sales)/y.sales:0};}).sort((a,b)=>Math.abs(b.g)-Math.abs(a.g));
  const dMax=Math.max(1,...sd.map(({x,y})=>Math.abs(x.sales-y.sales)));
  document.getElementById('slotDelta').innerHTML=`<thead><tr><th>편성 구좌</th><th>화면</th><th class="num">기준일 매출</th><th class="num">전일 매출</th><th class="num">전일 대비</th><th>매출 증감</th><th class="num">기준일 클릭</th><th class="num">전일 대비</th><th class="num">운영 배너</th><th class="num">배너 1개 매출</th></tr></thead><tbody>${sd.map(({x,y})=>`<tr class="clickable" data-act="k:${esc(x.slot.code)}">${td(esc(x.slot.name))}${td(screenName(x.slot.code))}${td(fmt.money(x.sales),1)}${td(fmt.money(y.sales),1)}${td(deltaHTML(x.sales,y.sales),1)}${td(diffBar(x.sales-y.sales,dMax))}${td(x.clk==null?'<span class="pill none">결측</span>':fmt.cnt(x.clk),1)}${td(x.clk==null?'-':deltaHTML(x.clk,y.clk,'cnt'),1)}${td(fmt.n1(x.bn)+'개',1)}${td(fmt.money(x.perBn),1)}</tr>`).join('')}</tbody>`;
  /* 초안 */
  const top=s1.rows.slice().sort((a,b)=>b.sales-a.sales)[0],up=sd.filter(z=>z.g>0)[0],dn=sd.filter(z=>z.g<0)[0];const topT=t1.rows.filter(x=>x.wcnt>0).sort((a,b)=>b.sales-a.sales)[0];
  const evs=BANNERS.filter(b=>b.start<=L&&b.end>=L).sort((a,b)=>b.sales-a.sales);const miss=s1.rows.filter(x=>x.clk==null);
  document.getElementById('draft').innerHTML=`<h3>리포트 초안</h3><div class="desc">코드가 산출한 값만 인용합니다</div><ol>
    <li>기준일 편성 구좌 발생 매출은 <b>${fmt.money(s1.S)}</b>으로 전일 대비 ${deltaHTML(s1.S,s0.S)}, 전주 동요일 대비 ${deltaHTML(s1.S,sw.S)}입니다. 전체 실적 대비 구좌 매출 비중은 <span class="nw">${fmt.pct(s1.S/s1.T)}입니다</span>.</li>
    <li>매출 상위 구좌는 ${esc(top.slot.name)}(${fmt.money(top.sales)})이며, 가중치 상위 3개 구좌(${s1.rows.slice(0,3).map(x=>esc(x.slot.name)).join(', ')})가 가중치의 <span class="nw">${fmt.pct(s1.rows.slice(0,3).reduce((a,x)=>a+x.w,0))}를 차지</span>합니다.</li>
    <li>전일 대비 ${up?`가장 늘어난 구좌는 ${esc(up.x.slot.name)}(${deltaHTML(up.x.sales,up.y.sales)})`:'늘어난 구좌가 없고'}, ${dn?`가장 줄어든 구좌는 ${esc(dn.x.slot.name)}(${deltaHTML(dn.x.sales,dn.y.sales)})입니다.`:'줄어든 구좌는 없습니다.'}</li>
    <li>편성 사용량은 ${fmt.n1(t1.W)}건(가중치 반영)으로 활동 팀 ${t1.n}개, 매출 1위 팀은 ${topT?esc(topT.team.name)+' '+fmt.money(topT.sales):'-'}입니다. 기준일 노출 행사 ${fmt.cnt(evs.length)}건 중 1위는 ${evs[0]?esc(evs[0].title)+' ('+esc(evs[0].team)+', '+fmt.money(evs[0].sales)+')':'-'}입니다.</li>
    <li>트래픽: 편성 구좌 클릭 ${fmt.cnt(clk(s1))}건(전일 대비 ${deltaHTML(clk(s1),clk(s0),'cnt')}), DAU ${fmt.cnt(pv(tr1,'DAU'))}, 별도탭 PV ${fmt.cnt(pv(tr1,'별도탭'))}. ${miss.length?miss.map(x=>esc(x.slot.name)).join(', ')+' 구좌는 기준일 클릭 값이 비어 있어 재수신 후 다시 계산합니다.':'클릭 결측 없음.'}</li></ol>
    <div class="note">날짜 기준: 추출은 접수일자, 배너 귀속은 주문일자 ≥ 전시시작일 하한 가드. 취소가 접수일자 기준으로 뒤늦게 반영되므로 직전 N일을 매일 다시 계산하고, 바뀐 구간은 "수정 반영"으로 표시합니다.</div>`;
  document.getElementById('cycle').innerHTML=[['1','전일 raw 추출','SQL 실적 + 트래픽 추출'],['2','정제·매칭·결합','Stage1~3 (F44) + 트래픽 결합'],['3','규칙 검증','규모·부호·코드·결측 검사'],['4','효율 평가 갱신','가중치·사용량·그룹 재계산'],['5','변동 요약','3종 정보·구좌별 증감 정리'],['6','리포트 초안','편성 데일리 리포트'],['7','승인·배포','승인 후 공유 채널로 발송'],['8','실행 로그','시각·건수·승인 결과']]
    .map(([n,t,d])=>`<div class="step"><div class="snum">${n}</div><div><b>${t}</b><div class="desc">${d}</div></div></div>`).join('');
};

/* ---------- 공통 동작: t 팀, m MD, b 브랜드, q 검색, k 구좌 선택 ---------- */
function act(code){const i=code.indexOf(':');const k=code.slice(0,i),v=code.slice(i+1);
  if(k==='k'){state.pick=v;state.view='slot';render(true);window.scrollTo(0,0);return;}
  if(k==='t')state.team=state.team===v?'':v;else if(k==='m')state.md=state.md===v?'':v;else if(k==='b')state.brand=state.brand===v?'':v;else if(k==='q')state.q=state.q===v?'':v.slice(0,40);
  if(state.view!=='event'){state.view='event';state.moreE=true;}state.limit=50;render(true);window.scrollTo(0,0);}

/* 날짜 입력: 브라우저·운영체제 날짜 형식과 무관하게 YYYY.MM.DD 로 보이도록 글자 칸 + 달력 버튼(숨은 date 입력의 달력)을 씀 */
function normDate(v){const m=String(v||'').trim().match(/^(\d{4})\D+(\d{1,2})\D+(\d{1,2})\D*$/)||String(v||'').trim().match(/^(\d{4})(\d{2})(\d{2})$/);return m?`${m[1]}-${m[2].padStart(2,'0')}-${m[3].padStart(2,'0')}`:'';}
function openPicker(id){const p=document.getElementById(id+'Pick');if(!p)return;p.value=normDate(document.getElementById(id).value);try{if(p.showPicker){p.showPicker();return;}}catch(e){}p.focus();p.click();}
/* 줄바꿈 정리: ' · '로 나뉜 구절과 괄호 묶음을 한 덩어리로 두어, 줄이 바뀔 때 구절 사이에서만 바뀌게 함 */
function addTxt(f,txt){/* 짧은 괄호 묶음(16자 이하)은 줄이 바뀌지 않게 */let k=0;txt.replace(/\([^()]{2,16}\)/g,(m,i)=>{if(!/[ ·]/.test(m))return m;if(i>k)f.appendChild(document.createTextNode(txt.slice(k,i)));const s=document.createElement('span');s.className='nw';s.textContent=m;f.appendChild(s);k=i+m.length;return m;});if(k<txt.length)f.appendChild(document.createTextNode(txt.slice(k)));}
function tidyText(root){if(!root||!document.createTreeWalker)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);const list=[];let n;
  while((n=w.nextNode())){const p=n.parentElement,t=n.nodeValue;if(!p||t.length<8||!/ · |\(/.test(t)||p.closest('.kg,.nw,script,style,svg,option,select,textarea,button,th,.chip,.ztag'))continue;list.push(n);}
  list.forEach(n=>{const segs=n.nodeValue.split(' · ');const f=document.createDocumentFragment();const first=!n.previousSibling,end=!n.nextSibling;
    segs.forEach((sg,i)=>{const last=i===segs.length-1;const whole=(i>0||first)&&(!last||end);const parts=whole?sg.split(/ (?=\()/):[sg];
      parts.forEach((pt,j)=>{const txt=pt+(j===parts.length-1&&!last?' ·':'');if(j>0)f.appendChild(document.createTextNode(' '));
        if(whole&&(/ /.test(txt.trim())||/^\(/.test(txt))){const s=document.createElement('span');s.className='kg';addTxt(s,txt);f.appendChild(s);}else addTxt(f,txt);});
      if(!last)f.appendChild(document.createTextNode(' '));});
    n.parentNode.replaceChild(f,n);});}

function init(){
  buildSlotOrder();fillFilterOptions();applyHash();tidyText(document.querySelector('.nav'));
  document.getElementById('appFoot').textContent=`${META.mock?META.dataKind+' · ':''}${META.baseDate} · ${APP.version}`;
  const on=(id,ev,fn)=>{const e=document.getElementById(id);if(e)e.addEventListener(ev,fn);};
  document.querySelectorAll('.nav button[data-view]').forEach(b=>b.addEventListener('click',()=>{state.view=b.dataset.view;state.limit=50;render(true);window.scrollTo(0,0);}));
  const onDate=()=>{const f=normDate(document.getElementById('fFrom').value),t=normDate(document.getElementById('fTo').value);if(f&&t&&applyCustom(f,t))render();else syncFilterInputs();};
  on('fFrom','change',onDate);on('fTo','change',onDate);
  ['fFrom','fTo'].forEach(k=>on(k+'Pick','change',e=>{if(e.target.value){document.getElementById(k).value=e.target.value.replace(/-/g,'.');onDate();}}));
  on('fTeam','change',e=>{const v=e.target.value.trim();state.team=TEAMS.some(t=>t.name===v)?v:'';render();});
  on('fMD','change',e=>{const v=e.target.value.trim();state.md=MDS.some(m=>m.code===v)?v:'';render();});
  on('fBrand','change',e=>{const v=e.target.value.trim();state.brand=BRAND_LIST.includes(v)?v:'';render();});
  on('fSlot','change',e=>{state.slot=e.target.value;render();});
  on('fQ','input',e=>{state.q=e.target.value.slice(0,40);state.limit=50;render();});
  on('fReset','click',resetFilters);on('eReset','click',resetFilters);on('btnCopy','click',copyLink);on('btnTheme','click',toggleTheme);on('btnNav','click',toggleNav);on('teamBack','click',()=>{state.team='';state.md='';render(true);});
  on('eMore','click',()=>{state.limit+=50;render();});
  const dt=document.getElementById('dimToggle');if(dt){dt.checked=dimOn();dt.addEventListener('change',()=>{try{localStorage.setItem('hubDim',dt.checked?'1':'0');}catch(e){}const ps=document.getElementById('phoneShot');if(ps)ps.classList.toggle('nodim',!dt.checked);});}
  document.addEventListener('click',e=>{const t=e.target;if(!(t instanceof Element))return;
    const cb=t.closest('[data-cal]');if(cb){openPicker(cb.dataset.cal);return;}
    const pr=t.closest('[data-preset]');if(pr){applyPreset(pr.dataset.preset);render();return;}
    const cl=t.closest('[data-clear]');if(cl){state[cl.dataset.clear]='';render();return;}
    const go=t.closest('[data-go]');if(go){state.view=go.dataset.go;render(true);window.scrollTo(0,0);return;}
    const a=t.closest('[data-act]');if(a){act(a.dataset.act);return;}
    const ht=t.closest('[data-heat]');if(ht){state.heat=ht.dataset.heat;render();return;}
    const rk=t.closest('[data-rank]');if(rk){state.rank=rk.dataset.rank;render();return;}
    const mp=t.closest('[data-map]');if(mp){state.map=mp.dataset.map;render();return;}
    const mt=t.closest('[data-metric]');if(mt){state.metric=mt.dataset.metric;render();return;}
    const sc=t.closest('[data-scr]');if(sc){state.scr=sc.dataset.scr;state.pick='';render();return;}
    const pk=t.closest('[data-pick]');if(pk){state.pick=pk.dataset.pick;if(state.view!=='slot')state.view='slot';render(true);return;}
    const tg=t.closest('[data-toggle]');if(tg){if(tg.dataset.toggle==='E')state.moreE=!state.moreE;else state.moreM=!state.moreM;render();return;}
    const h=t.closest('th.sortable');if(h){const k=h.dataset.key;if(state.sort.key===k)state.sort.dir=-state.sort.dir;else state.sort={key:k,dir:k==='team'||k==='slot'?1:-1};render();return;}});
  document.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){const el=e.target&&e.target.closest?e.target.closest('[data-pick],[data-act]'):null;if(el){e.preventDefault();if(el.dataset.pick){state.pick=el.dataset.pick;if(state.view!=='slot')state.view='slot';render(true);}else act(el.dataset.act);}}});
  window.addEventListener('hashchange',()=>{applyHash();render();});
  let rz=0;window.addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(state.view==='slot'||state.view==='team')render();},200);});   /* 지도는 폭에 맞춰 다시 그린다 */
  render();
}
/* 시작: 데이터를 다 읽은 뒤 화면을 그린다. 실패하면 이유를 보여 준다 */
function loadFailed(e){console.error(e);document.getElementById('loadBox').innerHTML='<b>데이터를 불러오지 못했습니다</b><p>잠시 후 새로고침해 주세요. 계속되면 담당자에게 아래 내용을 알려 주세요.</p><p id="loadErr">'+esc(e&&e.message||e)+'</p>';}
function boot(){applyTheme();applyNav();return fetchData().then(()=>{document.querySelector('.app').classList.remove('loading');document.getElementById('loadBox').hidden=true;init();}).catch(loadFailed);}
if(typeof fetch==='function')boot();
