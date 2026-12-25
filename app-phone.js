/* 모바일 편성 허브 v3.7 — 구좌별 현황의 휴대폰 화면. 앱 화면 하나를 그대로 내려 보며 편성 구좌 전부를 확인하고 고른다.
   이미지와 구좌 자리는 data.js 의 LAYOUT(img, wh, box), 홈 화면에 놓이는 순서는 아래 PHONE_HOME. 화면(틀·이미지)은 한 번만 만들고, 기간·지표가 바뀌면 이름표와 색만 바꾼다(보던 위치 유지) */
'use strict';
/* 구좌 코드 = 구좌 이미지, ['글자'] = 구좌가 아닌 영역(자리만 알림). home_eventicon 한 장에 1·2번줄이 함께 있다 */
const PHONE_HOME=['home_banner_2','home_banner','home_onair','home_tvplus','home_show','home_eventicon','home_mditem_not_auto','home_timespecial_2',['카드 즉시할인'],'home_spex','home_shorts','home_pgm_new',['실시간 인기 검색어'],'home_spex_3','home_brand','home_ad','home_themeSpex','home_spex_2',['지금 눈여겨볼 상품'],'home_mditem_auto',['요즘 방송에서 인기 있는 상품'],'home_cateBest',['많이 선택한 상품 · 공지']];
const PHONE_TABS=[['모바일','라이브'],['브랜드','라인업'],['','현대홈쇼핑','home'],['환절기','건강식품','tab'],['현대','백화점'],['현대','아울렛','outlet'],['실시간','랭킹'],['','혜택'],['','편성표']];
const PHONE_BAR={img:'app_tabbar.jpg',wh:[585,96]},PHONE_HEAD={img:'app_header.jpg',wh:[585,74]};
const capImg=(m,alt)=>m.img?`<img src="img/${m.img}" width="${m.wh[0]}" height="${m.wh[1]}" alt="${esc(alt||'')}" draggable="false">`:'<div class="ph-none">이미지 없음</div>';
const boxCss=b=>(b=b||[1.5,3,97,94],`left:${b[0]}%;top:${b[1]}%;width:${b[2]}%;height:${b[3]}%`);
/* 구좌 이미지 한 장 + 구좌 자리(행사 상세 창) */
function shotImg(code){const m=LAYOUT[code]||{};return `<span class="shot1">${capImg(m,'')}<i class="zn" style="${boxCss(m.box)}"></i></span>`;}
const flag=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:v!=='0';}catch(e){return d;}};
const dimOn=()=>flag('hubDim',true),toneOn=()=>flag('hubTone',false);
const smooth=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
let phKey='',phView='home',phPop=false,phPick='';   /* phPick: 마지막으로 보여 준 구좌. 고른 구좌가 이 값과 다를 때만 그 자리로 옮긴다 */
const pid=c=>SLOT_ORDER.indexOf(c);
const sameImg=c=>LAYOUT[c].img?SLOT_ORDER.filter(q=>LAYOUT[q].img===LAYOUT[c].img):[c];   /* 이미지 한 장을 함께 쓰는 구좌 */
const zoneBtn=(c,cls)=>`<button type="button" class="pz ${cls||''}" id="pz${pid(c)}" data-ph="${esc(c)}" style="${boxCss(LAYOUT[c].box)}"><span class="ptag" id="pt${pid(c)}"></span></button>`;
function phoneShell(){
  const auto=new Map(AUTO_SLOTS.map(s=>[s.code,s])),plan=new Set(SLOT_ORDER);
  const sect=c=>{if(Array.isArray(c))return `<div class="ph-skip">${esc(c[0])}<small>편성 구좌 아님</small></div>`;const m=LAYOUT[c];
    if(auto.has(c))return `<div class="ph-sec ph-off">${capImg(m,auto.get(c).name)}<span class="ptag off">자동노출 · ${esc(auto.get(c).name)}</span></div>`;
    return `<div class="ph-sec">${capImg(m,'')}${sameImg(c).map(q=>zoneBtn(q)).join('')}</div>`;};
  const view=(v,h)=>`<div class="ph-view" id="phv-${v}" tabindex="0" aria-label="앱 화면: ${screenOf(v)}">${h}</div>`,one=v=>SLOT_ORDER.filter(c=>LAYOUT[c].scr===v).map(sect).join('')||'<div class="ph-skip">편성 구좌 없음</div>';
  const mark=v=>SLOT_ORDER.some(c=>LAYOUT[c].scr===v),pop=SLOT_ORDER.filter(c=>LAYOUT[c].scr==='popup');
  /* 데이터에는 있는데 화면 순서에 없는 구좌도 빠뜨리지 않는다 */
  const shown=new Set();PHONE_HOME.forEach(c=>{if(LAYOUT[c])sameImg(c).forEach(q=>shown.add(q));});
  const home=PHONE_HOME.filter(c=>Array.isArray(c)||plan.has(c)||auto.has(c)).concat(SLOT_ORDER.filter(c=>LAYOUT[c].scr==='home'&&!shown.has(c)));
  return `<div class="ph-head">${capImg(PHONE_HEAD,'')}</div>
    <div class="ph-tabs" id="phTabs">${PHONE_TABS.map(([s,n,v])=>v?`<button type="button" data-phv="${v}" id="pht-${v}"${v!=='home'&&mark(v)?' class="slot"':''}><small>${s}</small>${n}</button>`:`<span><small>${s}</small>${n}</span>`).join('')}</div>
    <div class="ph-body">${view('home',home.map(sect).join(''))}${view('tab',one('tab'))}${view('outlet',one('outlet'))}${view('today',one('today'))}
      ${pop.length?`<div class="ph-pop" id="phPop" hidden><div class="ph-popbox">${pop.map(sect).join('')}<button type="button" class="ph-popx" data-phpop="0">닫기</button></div></div>`:''}</div>
    <div class="ph-bar">${capImg(PHONE_BAR,'')}<button type="button" data-phv="home" aria-label="홈 화면" style="left:0;width:20%"></button><button type="button" data-phv="today" id="pht-today" class="slot" aria-label="오늘혜택 화면" style="left:41%;width:18%"></button></div>`;}
const screenOf=v=>(SCREENS.find(s=>s[0]===v)||['','-'])[1];
/* 휴대폰 안의 화면 바꾸기(홈·별도탭·아울렛탭·오늘혜택, 팝업은 홈 위에 겹침) */
function phoneGo(v,pop){phView=v;phPop=!!pop;['home','tab','outlet','today'].forEach(k=>{const e=document.getElementById('phv-'+k),t=document.getElementById('pht-'+k);if(e)e.hidden=k!==v;if(t)t.setAttribute('aria-pressed',String(k===v));});
  const p=document.getElementById('phPop');if(p)p.hidden=!phPop;
  const t=document.getElementById('pht-'+v),box=document.getElementById('phTabs');if(t&&box&&v!=='today'&&t.offsetLeft!=null)box.scrollLeft=t.offsetLeft-(box.clientWidth-t.offsetWidth)/2;}
/* 고른 구좌 자리로 옮기기: 구좌 전체가 보이면 가운데, 화면보다 길면 위쪽을 맞춘다 */
function phoneReveal(code,how){const s=LAYOUT[code].scr;phoneGo(s==='popup'?'home':s,s==='popup');
  const box=document.getElementById('phv-'+phView),z=document.getElementById('pz'+pid(code));if(s!=='home'||!box||!z||!z.getBoundingClientRect||!box.scrollTo)return;
  const a=box.getBoundingClientRect(),b=z.getBoundingClientRect(),h=box.clientHeight;if(!h)return;
  box.scrollTo({top:Math.max(0,box.scrollTop+b.top-a.top-(b.height<h-60?(h-b.height)/2:40)),behavior:how||'auto'});}
/* 이름표·색·선택 표시 갱신 */
function drawPhone(ctx,vals,list){
  const k=state.metric,x=state.pick,el=document.getElementById('phone'),key=SLOT_ORDER.join()+AUTO_SLOTS.map(s=>s.code).join();
  if(phKey!==key){el.innerHTML=phoneShell();phKey=key;phPick='';}
  el.className='phone'+(dimOn()?' dim':'')+(toneOn()?' tone':'');
  const mx=Math.max(0,...[...vals.values()].map(v=>v.v)),line=c=>{const v=vals.get(c);return v?esc(v.text):'값 없음';};
  SLOT_ORDER.forEach((c,i)=>{const s=ctx.slots.byCode.get(c).slot,v=vals.get(c),z=document.getElementById('pz'+i),t=document.getElementById('pt'+i);if(!z||!t)return;
    z.style.setProperty('--a',v&&mx>0?(.45*Math.sqrt(Math.max(0,v.v)/mx)).toFixed(3):'0');z.setAttribute('aria-pressed',String(c===x));z.title=`${letterOf(c)} ${s.name} · ${METRICS[k][0]} ${v?v.text:'값 없음'}`;
    t.innerHTML=`<em>${letterOf(c)}</em>${esc(s.name)}<span>${line(c)}</span>`;});
  const i=list.indexOf(x),v=vals.get(x),s=ctx.slots.byCode.get(x).slot;
  document.getElementById('phStep').innerHTML=`<button type="button" data-step="-1" aria-label="이전 구좌"${list.length<2?' disabled':''}>‹</button><div aria-live="polite"><b>${letterOf(x)} ${esc(s.name)}</b><small>${METRICS[k][0]} ${line(x)}${v?` · ${v.rank+1}위`:''} · ${screenName(x)} 화면 · ${i+1}/${list.length}</small></div><button type="button" data-step="1" aria-label="다음 구좌"${list.length<2?' disabled':''}>›</button>`;
  document.getElementById('posHint').textContent=`빨간 테두리가 편성 구좌 · 화면을 내려 가며 누르거나 화살표로 차례로 볼 수 있습니다${toneOn()?` · 보라색이 진할수록 ${METRICS[k][0]} 값이 큼`:''}`;
  if(phPick!==x){const first=!phPick;phPick=x;phoneReveal(x,first?'auto':smooth());}
}
function phoneStep(d){const l=SLOT_ORDER.filter(c=>state.scr==='all'||LAYOUT[c].scr===state.scr);state.pick=l[(l.indexOf(state.pick)+d+l.length)%l.length];render();}
/* 휴대폰 안에서 누른 구좌는 화면을 옮기지 않는다(이미 보고 있는 자리) */
function phonePick(c){if(state.scr!=='all')state.scr=LAYOUT[c].scr;state.pick=c;phPick=c;render();}
/* 구좌별 현황 안에서 구좌를 바꾸는 것은 주소만 고쳐 쓴다(뒤로 가기 = 이전 화면, 광고 성과 센터와 같음). 다시 그린 버튼에 초점을 돌려준다 */
function refocus(box,k,v){const b=document.querySelector(`${box} [data-${k}="${v}"]`);if(b&&b.focus)b.focus({preventScroll:true});}
function pickSlot(t){const same=state.view==='slot',box=t.closest('#slotChips')?'#slotChips':t.closest('#slotTable')?'#slotTable':'';state.pick=t.dataset.pick;state.view='slot';render(!same);if(same&&box)refocus(box,'pick',state.pick);}
function phoneInit(){
  document.addEventListener('click',e=>{const t=e.target;if(!(t instanceof Element))return;
    const p=t.closest('[data-ph]');if(p){phonePick(p.dataset.ph);return;}
    const v=t.closest('[data-phv]');if(v){const c=SLOT_ORDER.find(q=>LAYOUT[q].scr===v.dataset.phv);phoneGo(v.dataset.phv);if(v.dataset.phv!=='home'&&c)phonePick(c);else{const h=document.getElementById('phv-home');if(h.scrollTo)h.scrollTo({top:0,behavior:smooth()});}return;}
    if(t.closest('[data-phpop]')){phoneGo('home');return;}
    const s=t.closest('[data-step]');if(s){phoneStep(+s.dataset.step);const b=document.querySelector(`#phStep [data-step="${s.dataset.step}"]`);if(b&&b.focus)b.focus();return;}
    if(t.closest('[data-pick],[data-scr]'))phPick='';},true);   /* 밖에서 고르면 같은 구좌여도 그 자리를 다시 보여 준다 */
  [['dimToggle','hubDim',dimOn],['toneToggle','hubTone',toneOn]].forEach(([id,key,f])=>{const c=document.getElementById(id);c.checked=f();c.addEventListener('change',()=>{try{localStorage.setItem(key,c.checked?'1':'0');}catch(e){}document.getElementById('phone').classList.toggle(id==='dimToggle'?'dim':'tone',c.checked);if(state.view==='slot')render();});});
}
