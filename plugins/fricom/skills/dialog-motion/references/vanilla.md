# 바닐라 HTML/CSS 다이얼로그 모션

## A. 네이티브 `<dialog>` — CSS만으로 (권장)

JS 상태 관리 없이 열림/닫힘 양방향 모션이 동작한다. 코드가 가장 적고 깨질 여지도 가장 적다.

```html
<dialog id="confirm">
  <h2>삭제하시겠습니까</h2>
  <button data-close>취소</button>
  <button>삭제</button>
</dialog>
```

```css
dialog {
  /* 닫힌 상태 = 기본 상태 */
  opacity: 0;
  transform: translateY(var(--motion-rise)) scale(var(--motion-scale));

  transition:
    opacity   var(--motion-exit) var(--ease-exit),
    transform var(--motion-exit) var(--ease-exit),
    /* 아래 두 줄이 닫힘 애니메이션의 핵심 */
    overlay   var(--motion-exit) var(--ease-exit) allow-discrete,
    display   var(--motion-exit) var(--ease-exit) allow-discrete;
}

dialog[open] {
  opacity: 1;
  transform: translateY(0) scale(1);
  transition-duration: var(--motion-enter);
  transition-timing-function: var(--ease-enter);
}

/* 열릴 때의 출발점. display:none에서 시작하는 요소는 이것 없이는 진입 애니메이션이 없다 */
@starting-style {
  dialog[open] {
    opacity: 0;
    transform: translateY(var(--motion-rise)) scale(var(--motion-scale));
  }
}

/* 백드롭은 완전히 별개의 트랜지션이다 */
dialog::backdrop {
  background: rgb(0 0 0 / 0);
  transition:
    background var(--motion-exit) var(--ease-exit),
    overlay    var(--motion-exit) var(--ease-exit) allow-discrete,
    display    var(--motion-exit) var(--ease-exit) allow-discrete;
}
dialog[open]::backdrop {
  background: rgb(0 0 0 / 0.5);
  transition-duration: var(--motion-enter);
}
@starting-style {
  dialog[open]::backdrop { background: rgb(0 0 0 / 0); }
}
```

```js
document.querySelector("[data-open]").onclick = () => confirm.showModal();
document.querySelector("[data-close]").onclick = () => confirm.close();
```

### 왜 이 세 조각이 다 필요한가

- **`display ... allow-discrete`** — `display`는 보간 불가능한(discrete) 속성이다. 기본적으로는 값이 바뀌는 순간 즉시 적용되어 `block`→`none`이 0ms에 끝나고, 그래서 퇴장 애니메이션이 보이지 않는다. `allow-discrete`는 이 전환을 **끝**으로 미뤄준다.
- **`overlay ... allow-discrete`** — `showModal()`로 열린 다이얼로그는 top layer에 있다. `overlay`를 같이 트랜지션하지 않으면 닫는 즉시 top layer에서 빠져나와, 애니메이션이 남아 있는 동안 다른 요소 뒤로 가려진다.
- **`@starting-style`** — 브라우저는 `display:none`이던 요소에 "이전 스타일"이 없으므로 진입 애니메이션을 시작할 기준점이 없다. `@starting-style`이 그 첫 프레임을 제공한다.

세 개 중 하나만 빠져도 증상이 다르게 나타난다. 진단 시 어느 것이 빠졌는지로 증상을 역추적할 수 있다.

### 순서 주의

`@starting-style` 블록은 `dialog[open]` 규칙보다 **뒤에** 둔다. 앞에 두면 같은 명시도의 후속 규칙에 덮여 무시된다.

## B. 네이티브 `<dialog>` — JS로 (구형 브라우저 지원)

`@starting-style`을 못 쓰는 환경. 클래스 토글로 상태를 만들고 애니메이션이 끝난 뒤 실제로 닫는다.

```css
dialog {
  opacity: 0;
  transform: translateY(var(--motion-rise)) scale(var(--motion-scale));
  transition:
    opacity   var(--motion-enter) var(--ease-enter),
    transform var(--motion-enter) var(--ease-enter);
}
dialog.is-open   { opacity: 1; transform: translateY(0) scale(1); }
dialog.is-closing {
  opacity: 0;
  transform: translateY(var(--motion-rise)) scale(var(--motion-scale));
  transition-duration: var(--motion-exit);
  transition-timing-function: var(--ease-exit);
}
```

```js
function openDialog(el) {
  el.showModal();
  // 한 프레임 뒤에 클래스를 붙여야 브라우저가 시작 상태를 렌더한 뒤 전환한다.
  // 같은 프레임에 붙이면 브라우저가 두 스타일을 합쳐버려 애니메이션이 생략된다.
  requestAnimationFrame(() => el.classList.add("is-open"));
}

function closeDialog(el) {
  if (el.classList.contains("is-closing")) return;   // 연타 방어
  el.classList.remove("is-open");
  el.classList.add("is-closing");

  const done = () => {
    el.classList.remove("is-closing");
    el.close();
  };

  const ms = parseFloat(getComputedStyle(el).transitionDuration) * 1000;
  if (!ms) return done();                            // duration 0이면 이벤트가 안 온다

  const onEnd = (e) => {
    if (e.target !== el) return;                     // 자식 요소의 transition이 버블링된 것 무시
    el.removeEventListener("transitionend", onEnd);
    clearTimeout(timer);
    done();
  };
  el.addEventListener("transitionend", onEnd);
  const timer = setTimeout(onEnd.bind(null, { target: el }), ms + 80);  // 안전망
}

// Esc는 <dialog>가 직접 close()를 호출하므로 가로채서 모션 경로로 돌린다
dialog.addEventListener("cancel", (e) => {
  e.preventDefault();
  closeDialog(e.target);
});
```

**세 개의 방어 장치가 각각 왜 있는지:**

- `requestAnimationFrame` — 없으면 진입 애니메이션이 통째로 생략된다. 가장 흔한 실수.
- `e.target !== el` — 다이얼로그 내부 버튼의 hover 트랜지션이 버블링돼서 다이얼로그를 조기에 닫아버리는 버그를 막는다.
- `setTimeout` 안전망 — 탭이 백그라운드로 가거나 애니메이션이 중간에 취소되면 `transitionend`가 오지 않는다. 이게 없으면 다이얼로그가 화면에 영구히 남는다.

## C. `div` 수동 구현

`<dialog>`가 아닌 `div` 오버레이라면 모션 이전에 구조를 확인한다. 다음이 빠져 있으면 모션만 고쳐도 품질 문제는 남는다:

- 포커스 트랩 (Tab이 배경 요소로 나가지 않는지)
- 배경 `inert` 또는 `aria-hidden`
- Esc 키 핸들러
- 닫은 뒤 트리거로 포커스 반환
- `role="dialog"` + `aria-modal="true"` + `aria-labelledby`

**가능하면 `<dialog>`로 옮길 것을 제안한다** — 위 다섯 개가 전부 공짜가 된다. 다만 사용자가 모션만 요청했다면 마이그레이션을 임의로 진행하지 말고, 제안만 하고 모션을 먼저 고친다.

모션 자체는 B의 클래스 토글 방식을 그대로 쓴다. 차이는 `showModal()`/`close()` 대신 `hidden` 속성이나 `.is-mounted` 클래스로 마운트를 제어하는 것뿐이다:

```js
function openOverlay(el) {
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add("is-open"));
}
function closeOverlay(el) {
  // ...B와 동일, done()에서 el.close() → el.hidden = true
}
```

백드롭과 패널이 별개의 DOM 노드이므로 `transitionend`는 **패널**에서 듣는다. 백드롭이 더 긴 duration을 가지면 백드롭 기준으로 바꾼다.

## D. 바텀시트

```css
.sheet {
  transform: translateY(100%);
  transition: transform 280ms var(--ease-exit);
}
.sheet.is-open {
  transform: translateY(0);
  transition-duration: 320ms;
  transition-timing-function: cubic-bezier(0.32, 0.72, 0, 1);  /* iOS 시트 느낌 */
}
```

시트는 **scale을 쓰지 않는다.** 이동 거리가 화면 높이만큼 길어서 scale까지 겹치면 왜곡돼 보인다. duration도 다이얼로그보다 길어야 한다 — 짧으면 "튀어오른다"는 느낌이 된다.

## 흔한 함정 정리

- `height: auto` → `height: 300px` 트랜지션은 동작하지 않는다. 내용에 따라 크기가 변하는 애니메이션이 필요하면 `max-height`(고정값)나 `grid-template-rows: 0fr → 1fr`, 또는 그냥 `transform: scaleY()`를 쓴다.
- `visibility`는 discrete지만 `allow-discrete` 없이도 트랜지션 지연이 적용된다. `display`와 헷갈리지 않는다.
- `dialog:not([open])`에 스타일을 주려면 UA 기본 `display: none`을 이겨야 한다. 위 레시피는 `display`를 트랜지션 대상으로 삼아 해결한다.
- 다이얼로그 내부에 `overflow: auto` 영역이 있고 `transform`이 걸려 있으면 일부 브라우저에서 스크롤이 흐리게 렌더된다. 애니메이션이 끝난 뒤 `transform: none`으로 정리하면 사라진다(`transitionend`에서 클래스 추가).
