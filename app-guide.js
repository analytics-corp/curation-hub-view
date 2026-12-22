/* 모바일 편성 허브 — 기준 안내 화면 (지표 정의는 index.html, 나머지 설명은 이 파일) */
'use strict';
const GUIDE_MORE=`    <div class="section-title"><h2>허브 구성과 데이터 흐름</h2></div>
    <div class="card"><dl>
      <dt>허브 · 엔진 · 체계</dt><dd>모바일 편성 허브(비전) → 모바일 편성 자원·성과 관리 에이전트(허브를 매일 운영하는 엔진) → 모바일 편성 효율 관리 체계(월 단위 리포트). 산출물은 편성 데일리 리포트입니다.</dd>
      <dt>5개 모듈</dt><dd>1 효율 관리 체계 · 2 자원·성과 관리(월 → 일 전환) · 3 데일리 리포트 · 4 데이터 기반 예측 · 5 동업계 편성 비교.</dd>
      <dt>계층</dt><dd>L1 데이터(SQL·Python 코드) → L2 규칙 검증(코드) → L3 에이전트(변동 요약·초안) → L4 운영(스케줄·승인·알림) → L5 전달(메신저·메일·공유 폴더).</dd>
      <dt>원천</dt><dd>일별 주문 단위 CSV(파라미터 전체일별 F2 계열) + 전시 배너 마스터(Stage1 Ver.20) + 구좌명 재정의(260730, 99건) + 트래픽 원천.</dd>
      <dt>소급 변동</dt><dd>취소가 접수일자 기준으로 뒤늦게 반영되므로 직전 N일을 매일 다시 계산하고, 바뀐 구간은 "수정 반영"으로 표시합니다.</dd>
    </dl></div>
    <div class="section-title"><h2>화면 구성 근거</h2></div>
    <div class="card"><dl>
      <dt>편성 요약</dt><dd>사내 Power BI 보고서(모바일 요약·일별·주 추세, 쇼핑라이브 실적)의 읽기 습관을 따릅니다. 조회 기간은 시작일·종료일, 상위 5개(BEST 5) 목록, 증감 병기, 표 안의 값은 농도로 표시.</dd>
      <dt>구좌별 현황</dt><dd>Hmall 광고 구좌 안내 페이지의 양식을 그대로 옮겼습니다. 왼쪽은 실제 앱 화면 캡처이고 빨간 점선과 글자 이름표(A~Q)가 선택한 구좌입니다(구좌 밖은 흐리게, 끌 수 있음). 오른쪽에서 화면 그룹과 구좌 칩을 고르면 결과 카드(지표 8개와 비교 기간 증감, 순위)가 바뀌고, 지표 카드를 누르면 순위 기준이 바뀝니다. 그 아래는 매출 추이, 행사 TOP 5, 팀별 사용 비중, 리포트 1번 시트 표, 가중치, 주요 탭 PV입니다.</dd>
      <dt>영업팀별 현황</dt><dd>팀마다 "쓴 비중"과 "번 비중"을 한 줄에 나란히 놓는 덤벨 차트를 먼저 보고, 효율 지도에서 팀을 눌러 MD까지 내려갑니다. 4그룹 분류 규칙은 시각화 차트(Ver.12)와 같습니다.</dd>
      <dt>색 · 차트 규칙</dt><dd>크기는 한 색 계열의 농도로, 증감은 초록·빨강 상태색으로만 표시합니다. 막대는 얇게, 격자는 가는 실선, 값은 끝점과 상위 항목에만 직접 표기하고 나머지는 표와 툴팁이 맡습니다. 두 개의 세로축을 한 차트에 겹치지 않습니다.</dd>
      <dt>참고</dt><dd>Hmall 광고 구좌 안내(hmall-ad-map), 광고 성과 센터(adcenter-view)의 조회 조건, 홈쇼핑 편성 모니터링(hdhs)의 편성 히트맵, 대시보드 설계 패턴 연구(Bach 외, IEEE VIS 2022), 모바일 화면 히트맵 분석 사례.</dd>
    </dl></div>
    <div class="section-title"><h2>링크 공유와 화면 갱신</h2></div>
    <div class="card"><dl>
      <dt>링크에 담기는 내용</dt><dd>화면(v), 기간(p), 팀(t), MD(m), 브랜드(b), 구좌(s), 검색어(q), 정렬(o), 지표(x), 화면 필터(c), 선택 구좌(k), 요일별 성과 지표(h), 증감 순위 기준(r), 구좌 효율 지도 기준(a). 상단 "링크 복사"로 복사하면 같은 화면이 다시 열립니다.</dd>
      <dt>갱신</dt><dd>매일 1회 전일 마감 데이터로 갱신합니다. 화면은 옆 폴더 <code>data/</code>의 <code>meta.json</code>과 CSV를 읽으므로, 데이터 파일만 바꾸면 되고 화면 코드는 고치지 않습니다.</dd>
      <dt>화면 버전</dt><dd id="verInfo"></dd>
    </dl></div>`;
V.guide=function(){
  const more=document.getElementById('guideMore');if(!more.innerHTML)more.innerHTML=GUIDE_MORE;
  document.getElementById('verInfo').textContent=`${APP.name} ${APP.version} (${APP.build} 빌드) · 데이터 기준일 ${fmt.date(META.baseDate)} · ${META.dataKind} (${fmt.date(META.dataMin)} ~ ${fmt.date(META.dataMax)}) · 파이프라인 ${META.pipeline}`;document.getElementById('mockNote').hidden=!META.mock;};
