# React 다이얼로그 모션

React의 핵심 문제는 **언마운트가 즉시 일어난다**는 것이다. `{open && <Dialog />}`로 조건부 렌더링하면 닫는 순간 DOM에서 사라져 퇴장 애니메이션이 재생될 기회가 없다. 해결책은 세 가지이고, **프로젝트에 이미 있는 것을 쓴다.**

먼저 확인:

```bash
grep -E '"(@radix-ui/react-dialog|framer-motion|motion|@headlessui/react|vaul|sonner)"' package.json
```

## A. Radix / shadcn-ui (`data-state`)

`@radix-ui/react-dialog`가 있으면 (shadcn `dialog.tsx`도 이것이다) 이미 언마운트 지연이 내장되어 있다. Radix의 `Presence`가 CSS 애니메이션이 끝날 때까지 기다린 뒤 DOM에서 제거한다.

**따라서 `transition`이 아니라 `animation`을 써야 한다.** Radix는 애니메이션 완료를 `animationend`로 감지하므로 `transition`만 걸면 언마운트가 즉시 일어난다. 이것이 shadcn 다이얼로그에서 닫힘 모션이 안 보이는 가장 흔한 원인이다.

```css
@keyframes dialogIn {
  from { opacity: 0; transform: translate(-50%, calc(-50% + var(--motion-rise))) scale(var(--motion-scale)); }
  to   { opacity: 1; transform: translate(-50%, -50%) scale(1); }
}
@keyframes dialogOut {
  from { opacity: 1; transform: translate(-50%, -50%) scale(1); }
  to   { opacity: 0; transform: translate(-50%, calc(-50% + var(--motion-rise))) scale(var(--motion-scale)); }
}
@keyframes backdropIn  { from { opacity: 0 } to { opacity: 1 } }
@keyframes backdropOut { from { opacity: 1 } to { opacity: 0 } }

[data-radix-dialog-content][data-state="open"]   { animation: dialogIn  var(--motion-enter) var(--ease-enter); }
[data-radix-dialog-content][data-state="closed"] { animation: dialogOut var(--motion-exit)  var(--ease-exit); }
[data-radix-dialog-overlay][data-state="open"]   { animation: backdropIn  var(--motion-enter) var(--ease-enter); }
[data-radix-dialog-overlay][data-state="closed"] { animation: backdropOut var(--motion-exit)  var(--ease-exit); }
```

**`translate(-50%, -50%)` 주의**: Radix/shadcn 다이얼로그는 `left:50%; top:50%; transform: translate(-50%,-50%)`로 중앙 정렬한다. keyframe에서 `transform`을 덮어쓰면 이 중앙 정렬이 날아가 다이얼로그가 화면 오른쪽 아래로 튀어나간다. 위처럼 **`translate(-50%,-50%)`를 keyframe 안에 포함시켜야 한다.** 모션 요청으로 왔는데 "위치가 이상하다"는 증상이 같이 있으면 이것이 원인이다.

Tailwind + `tailwindcss-animate`를 쓰는 프로젝트라면 유틸리티 클래스로도 된다:

```
data-[state=open]:animate-in data-[state=closed]:animate-out
data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0
data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95
data-[state=open]:duration-200 data-[state=closed]:duration-150
```

이 경우 duration만 조정하는 게 대개 정답이다. shadcn 기본값은 진입/퇴장이 모두 `200ms`로 같아서 닫힘이 느리게 느껴진다 — 퇴장을 `150ms`로 줄이는 한 줄이 체감 차이를 만든다.

## B. Framer Motion / `motion`

`AnimatePresence`가 언마운트를 지연시킨다.

```tsx
import { AnimatePresence, motion } from "framer-motion";

<AnimatePresence>
  {open && (
    <>
      <motion.div
        className="backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        className="panel"
        initial={{ opacity: 0, y: 8, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.96, transition: { duration: 0.15, ease: [0.4, 0, 1, 1] } }}
        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </>
  )}
</AnimatePresence>
```

**함정:**

- `exit`에 별도 `transition`을 주지 않으면 진입과 같은 easing이 적용된다. 퇴장용 값을 `exit` 객체 안에 직접 넣는다(위 예시).
- `AnimatePresence`의 **직계 자식**에 `key`가 없으면 교체 시 애니메이션이 생략된다. 자식이 하나뿐이고 조건부라면 없어도 되지만, 여러 다이얼로그를 번갈아 띄운다면 `key`를 준다.
- `AnimatePresence`는 그것을 렌더하는 컴포넌트가 함께 언마운트되면 동작하지 않는다. 부모 라우트가 사라지는 구조라면 `AnimatePresence`를 더 위로 올린다.
- Framer Motion은 포커스 트랩·Esc·`inert`를 제공하지 않는다. `<dialog>` 안에 넣거나 Radix와 조합하거나(Radix `asChild` + `motion.div`), 직접 구현한다.

`prefers-reduced-motion`은 `useReducedMotion()`으로 받아 duration을 0.001로 낮춘다:

```tsx
const reduce = useReducedMotion();
const d = reduce ? 0.001 : 0.22;
```

## C. 라이브러리 없음 — 네이티브 `<dialog>` + ref

의존성을 추가하지 않고 해결한다. `vanilla.md`의 CSS-only 레시피가 그대로 동작한다 — React 상태로 마운트를 제어하지 말고, **항상 마운트해두고 `showModal()`/`close()`로 제어**하는 것이 요점이다.

```tsx
function ConfirmDialog({ open, onClose, children }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();          // CSS의 allow-discrete가 퇴장을 처리한다
  }, [open]);

  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} onClose={onClose}>
      {children}
    </dialog>
  );
}
```

`{open && ...}` 조건부 렌더링을 쓰지 않는 것이 핵심이다. DOM에 계속 존재하되 `display:none` 상태이므로 접근성 트리에서도 빠져 있고, 퇴장 애니메이션을 위한 노드가 살아 있다.

내용이 무겁다면 `{open && <HeavyContent />}`를 `<dialog>` **내부**에만 적용한다 — 껍데기는 유지되므로 모션은 살아 있다. 다만 이 경우 퇴장 애니메이션 중에 내용이 먼저 사라지므로, 애니메이션이 끝날 때까지 유지할 로컬 상태가 필요하다:

```tsx
const [mounted, setMounted] = useState(open);
useEffect(() => { if (open) setMounted(true); }, [open]);
// <dialog onTransitionEnd={() => !open && setMounted(false)}>
```

## 공통: 열림 상태와 애니메이션 상태를 섞지 않기

```tsx
// 나쁨 — 애니메이션 진행 상태를 비즈니스 상태에 섞었다
const [state, setState] = useState<"closed" | "opening" | "open" | "closing">("closed");
```

애니메이션 단계를 React 상태로 관리하면 연타·라우트 이동·빠른 재열기에서 상태가 어긋나 다이얼로그가 갇힌다. **열림 여부만 boolean으로 두고, 전환 단계는 CSS(`data-state`, `[open]`)나 라이브러리(`AnimatePresence`)에 맡긴다.** 기존 코드가 4단계 상태 머신을 쓰고 있으면 이것이 "모션이 이상하게 꼬인다"는 증상의 원인일 가능성이 높다.
