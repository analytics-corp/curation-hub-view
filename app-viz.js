/* 모바일 편성 허브 — 효율 지도, 요일별 성과, 매출 증감 순위, 표 안의 작은 그림 (v3.6, 광고 성과 센터 v2.9에서 옮김)
   영업 MD도 보는 화면이라 새 요소에는 평가 문구를 쓰지 않고 값만 적는다 */
'use strict';
const p100=v=>(Math.max(0,Math.min(1,v||0))*100).toFixed(1);
const signed=(v,f)=>(v>0?'+':'')+f(v);

/* ---------- 요일별 성과: 62일 이하는 주 × 요일(한 칸이 하루), 그보다 길면 월 × 요일(하루 평균). 28일보다 짧게 조회하면 요일을 비교할 수 없어 종료일까지 4주를 보인다. 링크 h ---------- */
const HEATS={sales:['구좌 발생 매출',d=>sSales(d)],clk:['클릭수',d=>sClk(d)],use:['편성 사용량',(d,w)=>sUsage(d,w)],dau:['DAU',d=>{const i=PV_TABS.indexOf('DAU');return d.pv[i];}]};
const heatRange=r=>r.b-r.a+1<28?{a:Math.max(0,r.b-27),b:r.b,wide:true}:r;
function heatData(r,key,weights){
  const weekly=r.b-r.a+1<=62,rows=[],by=new Map(),avg=DOW.map(()=>[0,0]);
  for(let d=r.a;d<=r.b;d++){const w=dowOf(d),k=weekly?d-w:DATES[d].slice(0,7);
    if(!by.has(k)){const s=weekly?toISO(new Date(fromISO(DATES[d]).getTime()-w*DAY)):'';const o={label:weekly?+s.slice(5,7)+'/'+ +s.slice(8)+' 주':k,cells:DOW.map(()=>null)};by.set(k,o);rows.push(o);}
    const v=HEATS[key][1](DAILY[d],weights),o=by.get(k);if(!o.cells[w])o.cells[w]={s:0,n:0,d};
    if(v!=null){o.cells[w].s+=v;o.cells[w].n++;avg[w][0]+=v;avg[w][1]++;}}
  rows.forEach(o=>{o.vals=o.cells.map(c=>c&&c.n?c.s/c.n:null);});return {weekly,rows,avg:avg.map(a=>a[1]?a[0]/a[1]:null)};}
function renderHeat(ctx){
  const m=state.heat,hr=heatRange(ctx.r),h=heatData(hr,m,ctx.slots.weights),box=document.getElementById('heatBox');
  document.getElementById('heatTabs').innerHTML=Object.keys(HEATS).map(k=>`<button type="button" data-heat="${k}" aria-pressed="${k===m}">${HEATS[k][0]}</button>`).join('');
  const all=h.rows.flatMap(o=>o.vals).filter(v=>v!=null),lo=Math.min(...all),hi=Math.max(...all),desc=document.getElementById('heatDesc');
  if(!all.length){desc.textContent='';box.innerHTML='<div class="muted">선택 기간에 표시할 값이 없습니다.</div>';return;}
  /* 칸끼리 바로 비교되게 금액 단위를 하나로 맞춘다 */
  const f=v=>m==='sales'?(hi>=1e8?(v/1e8).toFixed(2)+'억':Math.round(v/1e4).toLocaleString('ko-KR')+'만'):m==='use'?fmt.n1(v):hi>=1e5?(v/1e4).toFixed(1)+'만':fmt.cnt(v);
  const al=v=>(hi>lo?.05+.5*Math.sqrt((v-lo)/(hi-lo)):.25).toFixed(3);   /* 하루만 크게 튀어도 나머지가 구분되게 제곱근 농도 */
  const av=h.avg.map((v,i)=>({v,i})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v||a.i-b.i),t=av[0],l=av[av.length-1];
  desc.textContent=(hr.wide?`종료일까지 4주(${rangeLabel(hr)})이고 `:'')+(h.weekly?'한 칸이 하루입니다.':'월마다 요일별 하루 평균입니다.')+(av.length>1?` 요일 평균은 ${DOW[t.i]}요일이 ${f(t.v)}, ${DOW[l.i]}요일이 ${f(l.v)}로 차이가 가장 큽니다.`:'');
  const cell=(v,c,tt)=>v==null?`<td class="${c?'none':'off'}">${c?'-':''}</td>`:`<td style="--a:${al(Math.max(lo,Math.min(hi,v)))}" title="${esc(tt+' · '+HEATS[m][0]+' '+f(v))}">${c&&h.weekly?`<small>${+DATES[c.d].slice(8)}일</small>`:''}${f(v)}</td>`;
  box.innerHTML=`<table class="wk"><thead><tr><th class="rl">${h.weekly?'주':'월'}</th>${DOW.map(d=>`<th>${d}</th>`).join('')}</tr></thead><tbody>${h.rows.map(o=>`<tr><th class="rl">${o.label}</th>${o.vals.map((v,i)=>cell(v,o.cells[i],h.weekly&&o.cells[i]?dayLabel(o.cells[i].d):o.label+' '+DOW[i]+'요일 평균')).join('')}</tr>`).join('')}<tr class="avg"><th class="rl">평균</th>${h.avg.map((v,i)=>cell(v,null,DOW[i]+'요일 평균')).join('')}</tr></tbody></table><div class="wk-key"><span>낮음</span>${[.05,.175,.3,.425,.55].map(a=>`<i style="--a:${a}"></i>`).join('')}<span>높음</span></div>`;}

/* ---------- 매출 증감 순위: 비교 기간보다 늘고 준 구좌·팀 각 5개. 링크 r ---------- */
const RANKS={slot:'편성 구좌',team:'영업팀'};
function driverRows(ctx,by){
  const pm=by==='slot'?new Map(ctx.prev.rows.map(x=>[x.slot.code,x.sales])):new Map(ctx.prevTeams.rows.map(x=>[x.team.name,x.sales]));
  return (by==='slot'?ctx.slots.rows.map(x=>({name:x.slot.name,act:'k:'+x.slot.code,c:x.sales,p:pm.get(x.slot.code)||0})):ctx.teams.rows.map(x=>({name:x.team.name,act:'t:'+x.team.name,c:x.sales,p:pm.get(x.team.name)||0})))
    .map(x=>Object.assign(x,{d:x.c-x.p})).sort((a,b)=>b.d-a.d||(a.name<b.name?-1:1));}
function renderDrivers(ctx){
  const by=state.rank,box=document.getElementById('drList'),desc=document.getElementById('drDesc');
  document.getElementById('drTabs').innerHTML=Object.keys(RANKS).map(k=>`<button type="button" data-rank="${k}" aria-pressed="${k===by}">${RANKS[k]}</button>`).join('');
  if(!ctx.prev){desc.textContent='';box.innerHTML='<div class="muted">비교할 앞 기간의 데이터가 없어 증감을 계산할 수 없습니다.</div>';return;}
  const rows=driverRows(ctx,by),up=rows.filter(x=>x.d>=.5),dn=rows.filter(x=>x.d<=-.5).reverse(),show=up.slice(0,5).concat(dn.slice(0,5)),mx=Math.max(1,...show.map(x=>Math.abs(x.d)));
  desc.textContent=`구좌 발생 매출을 ${prevWord(ctx.p)}과 비교해 늘어난 ${RANKS[by]} ${up.length}개, 줄어든 ${RANKS[by]} ${dn.length}개 중 금액 변화가 큰 순으로 5개씩 보입니다.`;
  box.innerHTML=show.length?`<div class="dr-list">${show.map(x=>`<button type="button" class="dr-row" data-act="${esc(x.act)}" title="${esc(`${x.name} · 비교 기간 ${fmt.money(x.p)} → 선택 기간 ${fmt.money(x.c)}`)}"><span class="nm">${esc(x.name)}</span>${diffBar(x.d,mx)}<span class="dr-v ${x.d>0?'up':'down'}">${signed(x.d,fmt.money)}</span></button>`).join('')}</div>`:'<div class="muted">비교 기간과 차이가 없습니다.</div>';}

/* ---------- 효율 지도: 두 축 모두 로그 눈금, 원 넓이 = 매출. D={pts:[{id,name,x,y,size,tip}],avgX,refY,left} ---------- */
function logTicks(lo,hi,max){for(const set of [[1,2,5],[1,3],[1]]){const t=[];for(let e=Math.floor(Math.log10(lo));e<=Math.ceil(Math.log10(hi));e++)set.forEach(m=>{const v=m*Math.pow(10,e);if(v>=lo&&v<=hi)t.push(v);});if(t.length<=max||set.length===1)return t;}}
function mapPts(rows){const pts=rows.filter(r=>r.x>0&&r.y>0&&r.size>0).sort((a,b)=>b.size-a.size||(a.id<b.id?-1:1));return {pts,left:rows.length-pts.length,avgX:pts.length?pts.reduce((a,r)=>a+r.x,0)/pts.length:0};}
const MAPS={clk:['클릭 기준','클릭수(일평균)','클릭 1건당 매출',v=>fmt.cnt(v)+'건',v=>v>=1e4?v/1e4+'만건':fmt.cnt(v)+'건'],bn:['배너 기준','운영 배너수(일평균)','배너 1개당 매출',v=>fmt.n1(v)+'개',v=>v+'개']};   /* 링크 a */
function slotMapData(ctx,k){const f=k==='bn'?x=>x.aBn:x=>x.aClk||0,b=ctx.slots.rows.reduce((a,x)=>a+f(x),0);
  return Object.assign(mapPts(ctx.slots.rows.map(x=>({id:x.slot.code,name:x.slot.name,x:f(x),y:f(x)?x.aSales/f(x):0,size:x.sales,tip:`${screenName(x.slot.code)} 화면 · 배너 ${fmt.n1(x.aBn)}개/일 · 가중치 ${fmt.pct(x.w)}`}))),{refY:b?ctx.slots.S/ctx.slots.days/b:0});}
function teamMapData(ctx){return Object.assign(mapPts(ctx.teams.rows.filter(x=>x.wcnt>0).map(x=>({id:x.team.name,name:x.team.name,x:x.share*100,y:x.per1,size:x.sales,tip:`${x.team.bu} · 운영 배너 ${fmt.cnt(x.cnt)}건 · 매출 비중 ${fmt.pct(x.sShare)}`}))),{refY:ctx.teams.S/100});}
function mdMapData(ctx,team){const l=groupTop(bannersIn(ctx.r).filter(b=>b.team===team),b=>b.md),n=l.reduce((a,x)=>a+x.n,0),s=l.reduce((a,x)=>a+x.sales,0);
  return Object.assign(mapPts(l.map(x=>({id:x.key,name:x.key+' '+((MDS.find(m=>m.code===x.key)||{}).cat||''),x:x.n,y:x.sales/x.n,size:x.sales,tip:'선택 기간과 겹치는 행사 기준'}))),{refY:n?s/n:0});}
function renderSlotMap(ctx){const k=state.map,M=MAPS[k];document.getElementById('mapTabs').innerHTML=Object.keys(MAPS).map(q=>`<button type="button" data-map="${q}" aria-pressed="${q===k}">${MAPS[q][0]}</button>`).join('');
  drawMap('slotMap',slotMapData(ctx,k),{unit:'구좌',xl:M[1],yl:M[2],fx:M[3],tx:M[4],size:'구좌 발생 매출',pick:c=>{state.pick=c;state.scr='all';render(true);document.getElementById('slotDetail').scrollIntoView&&document.getElementById('slotDetail').scrollIntoView({block:'start'});}});}
function renderTeamMap(ctx){
  const t=state.team,g=id=>document.getElementById(id);g('teamMapTitle').textContent=t?t+' MD 효율 지도':'영업팀 효율 지도';g('teamBack').hidden=!t;
  g('teamMapHint').textContent=t?'원 하나가 MD 하나 · 오른쪽일수록 행사 수가 많고 위쪽일수록 행사 1건당 실적이 큼 · 원을 누르면 그 MD의 행사 목록':'원 하나가 팀 하나 · 오른쪽일수록 편성을 많이 쓰고 위쪽일수록 편성 1%당 매출이 큼 · 원을 누르면 그 팀의 MD 지도';
  if(t)drawMap('teamMap',mdMapData(ctx,t),{unit:'MD',xl:'행사 수',yl:'행사당 유입 실적',fx:v=>fmt.n1(v)+'건',tx:v=>v+'건',size:'구좌 유입 실적',pick:c=>act('m:'+c)});
  else drawMap('teamMap',teamMapData(ctx),{unit:'팀',xl:'편성 사용량 비중',yl:'편성 1%당 매출',fx:v=>v.toFixed(1)+'%',tx:v=>v+'%',size:'매출',pick:n=>{state.team=n;state.md='';render(true);}});}
function drawMap(boxId,D,o){
  const box=document.getElementById(boxId);box.innerHTML='';if(!D.pts.length||!(D.refY>0)){box.innerHTML='<div class="muted" style="padding:20px 0">선택 기간에 지도로 그릴 항목이 없습니다.</div>';return;}
  const W=Math.max(320,Math.round(box.clientWidth||900)),sm=W<600,H=sm?380:440,Lp=62,Rp=14,T=26,B=42,pw=W-Lp-Rp,ph=H-T-B;
  const xs=D.pts.map(r=>r.x).concat(D.avgX),ys=D.pts.map(r=>r.y).concat(D.refY),x0=Math.min(...xs)/1.6,x1=Math.max(...xs)*1.6,y0=Math.min(...ys)/1.7,y1=Math.max(...ys)*1.7;
  const X=v=>Lp+Math.log(v/x0)/Math.log(x1/x0)*pw,Y=v=>T+ph-Math.log(v/y0)/Math.log(y1/y0)*ph;
  const s=svg('svg',{viewBox:`0 0 ${W} ${H}`,role:'group','aria-label':`효율 지도: ${o.unit} ${D.pts.length}개의 ${o.xl}와 ${o.yl}`});const txt=(t,x,y,a,c)=>s.appendChild(svg('text',{x:x.toFixed(1),y:y.toFixed(1),'text-anchor':a,class:c||'mx'},t));
  logTicks(y0,y1,7).forEach(v=>{s.appendChild(svg('line',{x1:Lp,x2:Lp+pw,y1:Y(v),y2:Y(v),class:'grid'}));txt(fmt.money(v),Lp-6,Y(v)+4,'end');});
  logTicks(x0,x1,Math.max(3,Math.floor(pw/58))).forEach(v=>txt(o.tx(+v.toPrecision(2)),X(v),T+ph+16,'middle'));txt(o.xl+' →',Lp+pw,H-6,'end');txt(o.yl+' ↑',4,12,'start');
  const ax=X(D.avgX),ay=Y(D.refY);s.appendChild(svg('line',{x1:ax,x2:ax,y1:T,y2:T+ph,class:'mref'}));s.appendChild(svg('line',{x1:Lp,x2:Lp+pw,y1:ay,y2:ay,class:'mref'}));
  const mx=D.pts[0].size,P=D.pts.map(r=>({r,cx:X(r.x),cy:Y(r.y),rad:Math.max(4,Math.sqrt(r.size/mx)*(sm?18:27))}));
  P.forEach(p=>{const r=p.r,g=svg('g',{class:'pt '+(r.y>=D.refY?'hi':'lo'),tabindex:0,role:'button','data-pt':r.id,'aria-label':`${r.name}: ${o.xl} ${o.fx(r.x)}, ${o.yl} ${fmt.money(r.y)}, ${o.size} ${fmt.money(r.size)}`});g.appendChild(svg('circle',{cx:p.cx.toFixed(1),cy:p.cy.toFixed(1),r:p.rad.toFixed(1)}));
    const html=`<b>${esc(r.name)}</b><br>${o.size} <b>${fmt.money(r.size)}</b><br>${o.xl} ${o.fx(r.x)} · ${o.yl} ${fmt.money(r.y)}<br>${esc(r.tip)}`;bindTip(g,html);
    g.addEventListener('focus',()=>{const b=g.getBoundingClientRect();showTip(html,b.left+b.width/2,b.top);});g.addEventListener('blur',hideTip);
    g.addEventListener('click',()=>{hideTip();o.pick(r.id);});g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();hideTip();o.pick(r.id);}});s.appendChild(g);});
  /* 이름표: 다른 원·글자와 겹치지 않는 자리가 있을 때만 적는다. 나머지는 원에 마우스를 올리면 보인다 */
  const used=P.map(p=>[p.cx-p.rad*.7,p.cy-p.rad*.7,p.cx+p.rad*.7,p.cy+p.rad*.7]),tw=t=>[...t].reduce((a,c)=>a+(c.charCodeAt(0)>255?11.5:6.4),0),hit=b=>used.some(u=>b[0]<u[2]&&b[2]>u[0]&&b[1]<u[3]&&b[3]>u[1]);
  P.forEach(p=>{const w=tw(p.r.name),g=p.rad+4;const c=[[p.cx+g,p.cy+4,'start',p.cx+g],[p.cx-g,p.cy+4,'end',p.cx-g-w],[p.cx,p.cy-g-1,'middle',p.cx-w/2],[p.cx,p.cy+g+9,'middle',p.cx-w/2]].find(q=>q[3]>=Lp+2&&q[3]+w<=Lp+pw&&q[1]-10>=T&&q[1]+3<=T+ph&&!hit([q[3]-1,q[1]-10,q[3]+w+1,q[1]+3]));
    if(c){used.push([c[3]-2,c[1]-10,c[3]+w+2,c[1]+3]);txt(p.r.name,c[0],c[1],c[2],'mlab');}});
  box.appendChild(s);const lg=document.createElement('div');lg.className='legend';
  lg.innerHTML=`<span><i class="dot hi"></i>${o.yl}이 전체 값 이상</span><span><i class="dot lo"></i>전체 값 미만</span><span>세로 점선 = ${o.unit} 평균 ${o.fx(D.avgX)}</span><span>가로 점선 = 전체 ${fmt.money(D.refY)}</span><span>원 크기 = ${o.size}</span><span>눈금 간격은 배수 기준</span>${D.left?`<span>값이 0 이하라 뺀 ${o.unit} ${D.left}개</span>`:''}`;box.appendChild(lg);}

/* ---------- 작은 그림: 정확한 값은 옆 글자가 맡는다 ---------- */
const cellBar=(v,max,cls)=>v>0&&max>0?`<span class="cb"><i class="${cls||''}" style="width:${p100(v/max)}%"></i></span>`:'';
const diffBar=(d,max)=>`<span class="dr-trk"><span class="${d>0?'p':'m'}" style="width:${(Math.min(1,Math.abs(d)/(max||1))*50).toFixed(1)}%"></span></span>`;
function miniCols(vals){const n=vals.length||1,mx=Math.max(0,...vals.map(v=>v||0)),bw=84/n,w=Math.min(8,bw*.75);if(!(mx>0))return '';
  return `<svg class="ms" viewBox="0 0 84 22" preserveAspectRatio="none" aria-hidden="true"><path d="${vals.map((v,i)=>v>0?`M${(i*bw).toFixed(1)} 22V${(22-Math.max(1,v/mx*22)).toFixed(1)}h${w.toFixed(1)}V22Z`:'').join('')}"/></svg>`;}
const segBar=parts=>{const t=parts.reduce((a,x)=>a+x[1],0);return t?`<span class="sg" role="img" aria-label="${esc(parts.map(x=>x[2]).join(', '))}">${parts.filter(x=>x[1]>0).map(x=>`<i style="width:${p100(x[1]/t)}%;background:var(${x[0]})" title="${esc(x[2])}"></i>`).join('')}</span>`:'';};

/* ---------- 행사 한눈에 보기: 목록과 같은 조건의 행사를 그림 3개로 ---------- */
const RBIN=[[-Infinity,.05,'~5'],[.05,.1,'~10'],[.1,.2,'~20'],[.2,.3,'~30'],[.3,.5,'~50'],[.5,Infinity,'50~']];
function ratioBins(list){return RBIN.map(([a,b])=>list.filter(x=>x.tot>0&&x.sales/x.tot>=a&&x.sales/x.tot<b).length);}
function activeSeries(r,list){const b=bucketize(r);return {labels:b.labels,kind:b.kind,vals:b.groups.map(g=>list.filter(x=>x.start<=g.b&&x.end>=g.a).length)};}
function renderEventViz(r,list){
  const box=document.getElementById('eventViz');box.hidden=!list.length;if(!list.length){box.innerHTML='';return;}
  const ok=list.filter(x=>x.tot>0),S=ok.reduce((a,x)=>a+x.sales,0),T=ok.reduce((a,x)=>a+x.tot,0),bins=ratioBins(list),hot=T?RBIN.findIndex(([a,b])=>S/T>=a&&S/T<b):-1;
  const top=groupTop(list,x=>x.slot.name),mx=Math.max(1,top[0].sales),as=activeSeries(r,list),pk=as.vals.indexOf(Math.max(...as.vals)),word={d:'일별',w:'주별',m:'월별'}[as.kind];
  box.innerHTML=`<div class="card chart"><h3>구좌 매출 비중 구간별 행사 수</h3><div class="desc">${hot>=0?`진한 막대 = 전체 비중 ${fmt.pct(S/T)}가 속한 구간`:'전체 실적이 있는 행사가 없습니다'} · 단위 %</div><div id="evBins"></div></div>
    <div class="card"><h3>구좌별 유입 실적</h3><div class="desc">실적이 큰 구좌 ${Math.min(6,top.length)}개${top.length>6?` · 그 외 ${top.length-6}개 구좌는 생략`:''}</div>${top.slice(0,6).map(x=>`<div class="cv-row" title="${esc(x.key)} · 행사 ${x.n}건"><span class="nm">${esc(x.key)}</span><span class="trk"><i style="width:${p100(x.sales/mx)}%"></i></span><span class="v">${fmt.money(x.sales)}</span></div>`).join('')}</div>
    <div class="card chart"><h3>${word} 진행 행사 수</h3><div class="desc">가장 많은 때는 ${as.labels[pk]}, ${fmt.cnt(as.vals[pk])}건</div><div id="evActive"></div></div>`;
  columnChart(document.getElementById('evBins'),RBIN.map(b=>b[2]),bins,null,v=>fmt.cnt(v),{w:420,h:180,ints:true,label:'구좌 매출 비중 구간별 행사 수',hot,all:true});
  columnChart(document.getElementById('evActive'),as.labels,as.vals,null,v=>fmt.cnt(v),{w:420,h:180,ints:true,label:word+' 진행 행사 수',hot:pk});}
