---
name: dialog-motion
description: 다이얼로그·모달·시트·팝오버의 열림/닫힘 모션을 진단하고 고치거나, 처음부터 제대로 된 모션으로 만든다. 사용자가 "다이얼로그 모션 고쳐줘", "모달 애니메이션", "모달이 뚝 끊겨", "닫힐 때 애니메이션이 안 나와", "팝업이 툭 튀어나와", "부드럽게 열리게", "모션 어색해", "dialog motion", "modal animation", "transition 안 먹어" 같은 표현을 쓰면 즉시 이 스킬을 사용한다. 스택은 바닐라 HTML/CSS와 React(Radix·Framer Motion) 양쪽을 다룬다. 모션 토큰 정의, prefers-reduced-motion·포커스·스크롤 락 같은 접근성 처리까지 이 스킬 범위다. 차트 애니메이션이나 페이지 전환은 대상이 아니다.
---

# Dialog Motion

다이얼로그 모션 문제는 거의 항상 **네 가지 원인 중 하나**다. 코드를 고치기 전에 어느 것인지 먼저 특정한다 — 원인을 모르고 duration만 만지면 증상이 그대로 남는다.

| 증상 | 원인 | 해결 |
|---|---|---|
| 닫을 때 애니메이션이 안 보인다 | `display:none`이 즉시 적용돼 transition이 시작조차 못 함 | `allow-discrete` 또는 JS로 닫힘 대기 |
| 열 때만 애니메이션이 없다 | `display:none`에서 시작하는 요소에 시작 스타일이 없음 | `@starting-style` |
| 버벅이고 끊긴다 | `width`/`height`/`top`/`margin` 등 레이아웃을 유발하는 속성을 애니메이션 | `transform`·`opacity`만 |
| 동작은 하는데 어색하다 | 진입/퇴장 duration이 같거나 easing이 선형 | 퇴장을 더 짧게, 비대칭 easing |

## 작업 흐름

### 1. 대상 특정

- 직전 대화에서 다루던 파일이 있으면 그것
- 사용자가 경로를 줬으면 그것
- 없으면 검색: `role="dialog"`, `<dialog`, `showModal`, `modal-overlay`, `data-state=`, `AnimatePresence`, `Dialog.Root`

여러 다이얼로그가 있으면 **어느 것인지 사용자에게 확인**한다. 프로젝트 전체의 모든 모달을 임의로 손대지 않는다.

### 2. 스택 판별

- `<dialog>` 엘리먼트 → `references/vanilla.md`
- `div` + `.overlay` 수동 구현 → `references/vanilla.md` (후반부)
- React + Radix/shadcn(`data-state="open"`) → `references/react.md`
- React + Framer Motion(`AnimatePresence`) → `references/react.md`

### 3. 모션 토큰 정의

값을 컴포넌트에 흩뿌리지 않고 한곳에 모은다. 이미 디자인 토큰 파일이 있으면 **그 파일의 명명 규칙에 맞춰** 추가하고, 없으면 전역 CSS 최상단에 만든다.

```css
:root {
  /* duration — 퇴장은 진입보다 짧게. 닫기는 이미 결정된 동작이라 기다릴 이유가 없다 */
  --motion-enter: 220ms;
  --motion-exit: 150ms;

  /* easing — 진입은 감속(빠르게 나타나 부드럽게 정착), 퇴장은 가속(미련 없이 사라짐) */
  --ease-enter: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);

  /* 이동 거리 — 8~12px. 그 이상은 '날아온다'는 느낌이 되어 무겁다 */
  --motion-rise: 8px;
  --motion-scale: 0.96;
}
```

**스케일 값 주의**: `0.96`보다 작게(예: `0.8`) 잡으면 텍스트가 렌더링 중 흐려지고 "확대되는 팝업" 느낌이 난다. 다이얼로그는 미묘해야 한다. 반대로 삭제 확인처럼 주의를 끌어야 하는 경우에만 `0.92`까지.

**바텀시트는 다르다**: scale 없이 `translateY(100%)` → `0`, duration `280ms`. 실제로 이동 거리가 길기 때문에 더 긴 시간이 필요하다.

### 4. 구현

해당 references 파일의 레시피를 적용한다. 공통 원칙:

- **애니메이션은 `transform`과 `opacity`만** — 이 둘만 컴포지터에서 처리되어 메인 스레드를 막지 않는다. `width`, `height`, `top`, `left`, `margin`, `padding`은 매 프레임 레이아웃을 다시 계산하게 만든다.
- **백드롭은 별도로 트랜지션** — 패널과 백드롭의 duration을 같게 두면 백드롭이 늦게 사라지는 느낌이 든다. 백드롭 퇴장을 패널과 같거나 약간 짧게.
- **`transform-origin: center`** — 트리거 버튼 위치에 맞추고 싶은 유혹이 있지만, 모달은 화면 중앙에 독립적으로 존재하는 것으로 읽혀야 한다. 드롭다운·팝오버는 반대로 트리거 쪽 모서리를 origin으로.
- **`will-change`는 남용 금지** — 상시 켜두면 레이어가 계속 메모리에 남는다. 정말 필요하면 애니메이션 시작 시 켜고 끝나면 지운다. 대부분의 다이얼로그는 없어도 충분하다.
- **`backdrop-filter`와 transform 동시 사용 주의** — 저가 안드로이드에서 프레임이 떨어지는 대표 조합이다. 블러가 필수면 백드롭에만 걸고 패널 애니메이션과 겹치는 시간을 줄인다.

### 5. 접근성 처리

모션을 손대는 김에 같이 확인한다. 누락돼 있으면 채운다.

**prefers-reduced-motion** — 모션을 없애되 완전히 0으로 만들지 않는다:

```css
@media (prefers-reduced-motion: reduce) {
  dialog, dialog::backdrop, [data-dialog-panel] {
    transition-duration: 1ms !important;
    animation-duration: 1ms !important;
  }
}
```

`0s`가 아니라 `1ms`인 이유: duration이 정확히 0이면 `transitionend` 이벤트가 발화하지 않는다. JS로 닫힘을 대기하는 구현이라면 다이얼로그가 영구히 닫히지 않는 버그가 된다. CSS-only 구현이라도 나중에 JS 방식으로 바뀔 때를 대비해 1ms로 통일한다.

**스크롤 락** — 배경이 스크롤되면 모션이 아무리 좋아도 싸구려로 보인다:

```css
html:has(dialog[open]) {
  overflow: hidden;
  scrollbar-gutter: stable;  /* 스크롤바 폭만큼 배경이 밀리는 것 방지 */
}
```

`scrollbar-gutter`가 없으면 다이얼로그가 열릴 때 배경 레이아웃이 점프한다 — 사용자는 이것을 "모션이 튄다"고 표현한다. 실제 원인은 모션이 아니라 스크롤바다. **증상 진단 시 이걸 먼저 의심한다.**

**포커스와 Esc** — `<dialog>` + `showModal()`은 포커스 트랩, Esc 닫기, 배경 `inert` 처리를 전부 무료로 제공한다. `div` 수동 구현이라면 직접 만들어야 하고, 이것이 `<dialog>`로 옮길 가장 큰 이유다. 반환 포커스(닫은 뒤 원래 트리거 버튼으로)는 `<dialog>`도 자동이지만, 트리거가 닫히는 동안 DOM에서 사라지는 구조라면 직접 저장해둔다.

### 6. 검증

말로 "부드러워졌습니다"라고 하지 않는다. 실제로 확인한다:

1. 열기/닫기 **양방향** 모두 애니메이션이 보이는지 — 닫힘이 빠져 있는 게 가장 흔한 결함이다
2. 연타 — 애니메이션 중에 닫기를 다시 누르거나 열자마자 닫아도 상태가 깨지지 않는지
3. `prefers-reduced-motion` 켠 상태에서 **닫히기는 하는지**
4. 배경 레이아웃 점프가 없는지

브라우저에서 직접 확인할 수단이 있으면(`run` 스킬, Playwright, 스크린샷) 쓴다. 없으면 무엇을 검증하지 못했는지 사용자에게 명시한다.

## 브라우저 지원

CSS-only 방식(`@starting-style` + `transition-behavior: allow-discrete`)은 Chrome 117+, Safari 17.5+, Firefox 129+. 구형 지원이 필요하면 `references/vanilla.md`의 JS 방식으로 간다. 판단 기준:

- 사내 도구·대시보드·프로토타입 → CSS-only. 코드가 절반이고 JS 상태 관리가 없다.
- 공개 서비스에서 구형 브라우저 비중이 확인됨 → JS 방식.
- 모르면 프로젝트의 `browserslist`, `package.json`, 기존 CSS의 폴리필 흔적을 확인하고, 그래도 불명확하면 CSS-only로 하고 사용자에게 지원 범위를 알린다.

## 하지 않는 것

- 다이얼로그의 **레이아웃·내용·색을 함께 바꾸지 않는다.** 모션 요청에 디자인 변경을 끼워 넣으면 사용자는 무엇이 모션 때문에 달라졌는지 판단할 수 없게 된다.
- **자동 커밋하지 않는다.** 변경 요약을 보고하고 확인을 받는다.
- 애니메이션 라이브러리를 **새로 설치하지 않는다** — 프로젝트에 이미 있으면 쓰고, 없으면 CSS로 해결한다. 다이얼로그 모션에 라이브러리는 필요하지 않다.

## 작업 후 보고

```
다이얼로그 모션 적용 (<파일경로>:<line>)
- 원인: <위 표의 네 가지 중 무엇이었는지>
- 진입 <duration>/<easing>, 퇴장 <duration>/<easing>
- 접근성: reduced-motion / 스크롤 락 / 포커스 <각각 추가 or 기존>
- 검증: <실제로 확인한 것> / 미확인: <확인 못 한 것>
```
