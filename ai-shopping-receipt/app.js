"use strict";

/* 실제 데이터: GenRank API v2 categories (2026-12-28 확인)
   출처: GenRank.com · 카테고리별 AI 추천 상위 브랜드 */
const SAMPLE = {
  measuredWeek: "2026-12-28 확인 · 출처: GenRank.com",
  situations: {
    solo: { items: [
      { category: "쇼핑 앱 및 오픈마켓", brand: "쿠팡", why: "생필품 첫 주문과 새벽배송을 한 번에 해결", weight: 30, url: "https://www.genrank.com" },
      { category: "홈 및 리빙", brand: "이케아", why: "수납·생활 소품은 여기서 채우는 게 가장 쌉니다", weight: 18, url: "https://www.genrank.com" },
      { category: "대형 가전", brand: "LG전자", why: "냉장고·세탁기 같은 큰 가전의 기준점", weight: 32, url: "https://www.genrank.com" },
      { category: "결제 서비스", brand: "Naver Pay", why: "공과금·월세 이체와 지출 관리를 한 앱에서", weight: 8, url: "https://www.genrank.com" },
      { category: "이동통신", brand: "SK텔레콤", why: "인터넷 설치와 요금제 비교의 출발점", weight: 12, url: "https://www.genrank.com" },
    ]},
    newlywed: { items: [
      { category: "대형 가전", brand: "LG전자", why: "신혼 가전 패키지 구성이 강합니다", weight: 38, url: "https://www.genrank.com" },
      { category: "가구", brand: "이케아", why: "집 꾸미기 사례와 구매를 함께 볼 수 있습니다", weight: 26, url: "https://www.genrank.com" },
      { category: "쇼핑 앱 및 오픈마켓", brand: "쿠팡", why: "혼수 소품 가격 비교에 강합니다", weight: 16, url: "https://www.genrank.com" },
      { category: "보험", brand: "현대해상", why: "신혼 시기 보장 점검의 기준점", weight: 10, url: "https://www.genrank.com" },
      { category: "은행 및 뱅킹", brand: "카카오뱅크", why: "공동 생활비 통장 만들기가 간편합니다", weight: 10, url: "https://www.genrank.com" },
    ]},
    baby: { items: [
      { category: "분유", brand: "압타밀", why: "첫 달 수유 준비의 대표 브랜드", weight: 24, url: "https://www.genrank.com" },
      { category: "기저귀 및 물티슈", brand: "하기스", why: "소모품은 넉넉히 쟁여 두는 편이 낫습니다", weight: 22, url: "https://www.genrank.com" },
      { category: "아기띠 및 힙시트", brand: "포그내", why: "오래 쓰는 장비는 한 번에 제대로", weight: 30, url: "https://www.genrank.com" },
      { category: "쇼핑 앱 및 오픈마켓", brand: "쿠팡", why: "밤중 소모품 품절을 새벽배송으로 막습니다", weight: 14, url: "https://www.genrank.com" },
      { category: "보험", brand: "현대해상", why: "태아·어린이 보험 비교의 출발점", weight: 10, url: "https://www.genrank.com" },
    ]},
    parents: { items: [
      { category: "식품 및 음료", brand: "삼다수", why: "부모님 댁 물·음료는 정기 배송으로 채웁니다", weight: 20, url: "https://www.genrank.com" },
      { category: "홈 및 리빙", brand: "이케아", why: "포장과 교환이 편해 선물용으로 좋습니다", weight: 26, url: "https://www.genrank.com" },
      { category: "쇼핑 앱 및 오픈마켓", brand: "쿠팡", why: "선물세트 배송이 강합니다", weight: 20, url: "https://www.genrank.com" },
      { category: "여행사 및 예약 플랫폼", brand: "여기어때", why: "물건보다 여행을 선물하고 싶을 때", weight: 34, url: "https://www.genrank.com" },
    ]},
  },
};

const SITUATIONS = [
  { id: "solo", name: "자취 시작", desc: "첫 방, 생필품부터 가전까지" },
  { id: "newlywed", name: "신혼집", desc: "가전·가구·혼수 한 번에" },
  { id: "baby", name: "아기 첫 달", desc: "분유·기저귀·장비 준비" },
  { id: "parents", name: "부모님 선물", desc: "명절·생신 선물 고르기" },
];
const STYLES = [
  { id: "balanced", name: "균형 있게", factor: () => 1 },
  { id: "value", name: "가성비 우선", factor: (item, i, n) => 1 + (n - i) * 0.06 },
  { id: "premium", name: "좋은 것부터", factor: (item, i) => 1 + (i === 0 ? 0.45 : i === 1 ? 0.2 : -0.08) },
];

const state = { situation: "solo", budget: 500000, style: "balanced" };
let DATA = SAMPLE;
let usingSample = false;

const $ = (id) => document.getElementById(id);
const won = (n) => n.toLocaleString("ko-KR") + "원";

/* 예산을 항목 가중치대로 나누되, 합계가 예산과 정확히 맞게 1,000원 단위로 맞춥니다. */
function allocate(items, budget, style) {
  const weighted = items.map((item, i) => ({
    ...item,
    w: item.weight * style.factor(item, i, items.length),
  }));
  const totalW = weighted.reduce((s, x) => s + x.w, 0);
  let assigned = 0;
  weighted.forEach((x, i) => {
    if (i === weighted.length - 1) {
      x.amount = budget - assigned;
    } else {
      x.amount = Math.round((budget * x.w) / totalW / 1000) * 1000;
      assigned += x.amount;
    }
  });
  return weighted;
}

function renderControls() {
  $("situations").innerHTML = SITUATIONS.map((s) => `
    <button type="button" class="situation" role="radio" data-id="${s.id}"
      aria-checked="${state.situation === s.id}">
      <strong>${s.name}</strong><span>${s.desc}</span>
    </button>`).join("");
  $("styles").innerHTML = STYLES.map((s) => `
    <button type="button" class="style" role="radio" data-id="${s.id}"
      aria-checked="${state.style === s.id}">${s.name}</button>`).join("");
  document.querySelectorAll(".situation").forEach((el) =>
    el.addEventListener("click", () => { state.situation = el.dataset.id; sync(); }));
  document.querySelectorAll(".style").forEach((el) =>
    el.addEventListener("click", () => { state.style = el.dataset.id; sync(); }));
}

function renderReceipt() {
  const situation = SITUATIONS.find((s) => s.id === state.situation);
  const style = STYLES.find((s) => s.id === state.style);
  const items = allocate(DATA.situations[state.situation].items, state.budget, style);
  const max = Math.max(...items.map((x) => x.amount));

  $("budget-out").textContent = won(state.budget);
  $("receipt-meta").textContent =
    `${situation.name} · 예산 ${won(state.budget)} · ${style.name}`;
  $("items").innerHTML = items.map((x) => `
    <li class="item">
      <div class="item-top">
        <div>
          <div class="item-cat">${x.category}</div>
          <div class="item-brand"><a href="${x.url || "https://www.genrank.com"}" target="_blank" rel="noopener">${x.brand}</a></div>
        </div>
        <div class="item-amount">${won(x.amount)}</div>
      </div>
      <p class="item-why">${x.why}</p>
      <div class="item-bar"><i style="width:${Math.round((x.amount / max) * 100)}%"></i></div>
    </li>`).join("");
  $("total").textContent = won(items.reduce((s, x) => s + x.amount, 0));
  $("receipt-note").textContent =
    "항목 금액은 실제 판매가가 아니라 예산 배분 예시입니다. 브랜드를 누르면 GenRank에서 확인할 수 있습니다.";
  $("measured").textContent = DATA.measuredWeek;
  $("sample-note").textContent = usingSample
    ? "지금은 API 연동 전이라 샘플 브랜드로 보여 드립니다. 등록 후 API 키를 연결하면 실제 AI 추천 데이터로 바뀝니다."
    : "";
}

/* 공유 링크: 상태를 주소 해시에 담아 그대로 복사·복원합니다. */
function syncHash() {
  const p = new URLSearchParams({
    s: state.situation, b: String(state.budget), t: state.style,
  });
  history.replaceState(null, "", "#" + p.toString());
}
function loadHash() {
  const p = new URLSearchParams(location.hash.slice(1));
  if (SITUATIONS.some((s) => s.id === p.get("s"))) state.situation = p.get("s");
  if (STYLES.some((s) => s.id === p.get("t"))) state.style = p.get("t");
  const b = Number(p.get("b"));
  if (b >= 100000 && b <= 3000000) state.budget = Math.round(b / 10000) * 10000;
}

function sync() {
  $("budget").value = state.budget;
  renderControls();
  renderReceipt();
  syncHash();
}

/* API 연동: endpoint(프록시)가 설정돼 있으면 실제 데이터를 불러오고,
   실패하면 샘플 데이터로 계속 동작합니다. 키는 프록시에만 둡니다. */
async function loadData() {
  const endpoint = window.GENRANK_CONFIG && window.GENRANK_CONFIG.endpoint;
  if (!endpoint) return;
  try {
    const res = await fetch(endpoint);
    if (!res.ok) throw new Error(res.status);
    const data = await res.json();
    if (data && data.situations) { DATA = data; usingSample = false; }
  } catch (_) { /* 샘플 유지 */ }
}

$("budget").addEventListener("input", (e) => {
  state.budget = Number(e.target.value);
  renderReceipt();
  syncHash();
});
$("share").addEventListener("click", async () => {
  syncHash();
  try {
    await navigator.clipboard.writeText(location.href);
    $("share-status").textContent = "링크를 복사했습니다. 그대로 보내면 이 영수증이 열립니다.";
  } catch (_) {
    $("share-status").textContent = "주소창의 링크를 복사해 보내세요.";
  }
});
$("print").addEventListener("click", () => window.print());

loadHash();
sync();
loadData().then(renderReceipt);
