---
name: emoji-guard
description: 웹앱에 "이모지 입력 차단 + 기존 저장 데이터 이모지 정제"를 함께 통합한다. 사용자가 "새로 추가되는 메모/댓글/입력에도 이모지 안 들어오게", "이모지 입력 막아", "이모지 차단", "emoji guard", "emoji 입력 금지", "input에서 이모지 못 쓰게" 같은 표현을 쓰거나, 단순 일회성 삭제가 아니라 **앞으로도 이모지가 들어오지 않게** 해달라는 의도를 보이면 즉시 이 스킬을 사용해야 한다. 기존 데이터(Firestore/localStorage/REST 응답 등)도 함께 정제해야 한다는 요청이 같이 나오면 더 확실한 신호다. 파일에서 이모지를 일회성으로 지우기만 하는 요청은 [[emoji-stripper]]가 담당한다 — 그건 정적 텍스트 정리, 이건 런타임 게이트.
---

# Emoji Guard

웹앱(HTML/JS, 정적 사이트, SPA 등) 안에 **세 겹의 이모지 방어선**을 통합한다:

1. **입력 차단** — 사용자가 입력창에 이모지를 타이핑/붙여넣기로 넣는 즉시 제거
2. **저장 직전 방어** — 저장 핸들러에서 한 번 더 strip (붙여넣기 우회, 외부 입력 대비)
3. **로드 시 정제** — 기존에 저장된 데이터를 불러올 때 정제하고, 더러우면 저장소에도 깨끗한 값을 다시 써넣음

세 겹 모두 통합해야 "이미 들어가 있던 이모지"와 "앞으로 들어올 이모지" 양쪽이 모두 막힌다. 한 겹이라도 빠지면 사용자가 "그래도 이모지가 보여요"라며 다시 돌아온다.

## 작업 흐름

### 1. 대상 식별

- 직전 대화에서 편집한 파일(예: `~/projects/notepad/index.html`)이 있으면 그것
- 사용자가 명시한 경로
- 없으면 현재 작업 디렉토리에서 메인 진입 파일(`index.html`, `app.js`, `src/App.tsx` 등) 추론

### 2. 코드 구조 파악

이모지 가드는 다음 세 지점에 훅을 건다. 코드를 읽어 각 지점을 먼저 찾는다.

- **입력 엘리먼트**: `<input>`, `<textarea>`, `[contenteditable]`. composer/edit 화면 양쪽.
- **저장 핸들러**: form submit, "추가/저장" 버튼, `addDoc`/`updateDoc`/`fetch(POST)`/`localStorage.setItem` 등.
- **로드/구독 핸들러**: `onSnapshot` 콜백, `fetch(GET).then`, `localStorage.getItem` 직후, 초기 hydration.

동적으로 생성되는 입력(예: 편집 모드 textarea)이 있으면 그 생성 지점도 찾는다 — 정적 attach만으로는 안 잡힌다.

### 3. 코어 유틸 주입

스크립트 진입부에 다음을 추가한다 (모듈/스코프에 맞게 배치):

```js
const EMOJI_RE = /[\p{Extended_Pictographic}‍️⃣]|[\u{1F1E6}-\u{1F1FF}]/gu;
const stripEmojis = (s) => (s == null ? s : String(s).replace(EMOJI_RE, ""));

function attachEmojiFilter(el) {
  el.addEventListener("input", () => {
    const before = el.value;
    const cleaned = stripEmojis(before);
    if (cleaned === before) return;
    const start = el.selectionStart ?? cleaned.length;
    const diff = before.length - cleaned.length;
    el.value = cleaned;
    const pos = Math.max(0, start - diff);
    try { el.setSelectionRange(pos, pos); } catch {}
  });
}
```

**정규식이 커버하는 것**: 거의 모든 이모지(`Extended_Pictographic`) + ZWJ 시퀀스(`U+200D`, 가족 이모지 등) + 변이 선택자(`U+FE0F`) + 키캡 결합문자(`U+20E3`, `1️⃣`) + 국기 regional indicator(`U+1F1E6~U+1F1FF`).

**정규식이 의도적으로 남기는 것**: `°`(도), `—`(em dash), `·`(중점), `★`/`☆`(별, Extended_Pictographic 아님). UI에 흔히 쓰이는 기호다.

**소스 작성 주의**: 위 정규식 안에 보이지 않는 결합 문자(ZWJ, VS16, keycap)가 들어 있다. 에디터에서 줄을 다시 쓰면 사라질 수 있으니, **반드시 `‍`, `️`, `⃣` 같은 escape 형태로 쓴다**. 리터럴 invisible 문자는 피한다.

### 4. 입력 차단 attach

- **정적 input**: 엘리먼트 잡은 직후 `attachEmojiFilter($input)` 한 줄.
- **동적 input**(편집 모드 textarea 등): 렌더 함수에서 textarea 만든 직후 attach. innerHTML로 매번 새로 만든다면 매번 다시 attach(리스너 중복 걱정 없음 — 엘리먼트 자체가 새것).
- **React/Vue 같은 컨트롤드 input**: `onChange` 안에서 `setValue(stripEmojis(e.target.value))`. `attachEmojiFilter` 대신 framework 패턴을 따른다.
- **contenteditable**: `input` 이벤트는 같지만 `value` 대신 `innerText`. caret 보정은 Selection/Range API로. 일반적이지 않으면 일단 건너뛰고 사용자에게 별도 확인.

기존 input 핸들러(카운터, 버튼 활성화 등)보다 **먼저** attach 한다. 그러면 다음 핸들러는 이미 정제된 `value`를 본다 — 카운터가 깜빡이지 않는다.

### 5. 저장 직전 방어

저장 핸들러에서 값을 읽는 그 줄에 `stripEmojis(...)`를 한 번 더 감싼다.

```js
// before
const content = $input.value.trim();
// after
const content = stripEmojis($input.value).trim();
```

이유: 붙여넣기 직후 즉시 submit, devtools에서 직접 dispatch, 외부 라이브러리가 값을 채우는 경우 등 입력 필터를 우회하는 경로가 있을 수 있다. 한 줄 추가로 비용 0, 안전망 확보.

### 6. 로드 시 정제 + 저장소 되돌려쓰기

이 부분이 가장 자주 누락된다. 사용자가 "그래도 이모지가 보여요"라고 하는 99%는 **이미 저장된 데이터**에 이모지가 남아 있어서다.

패턴(Firestore `onSnapshot` 예):

```js
const sanitizingIds = new Set();
async function sanitizeExisting(rawDocs) {
  for (const d of rawDocs) {
    const original = d.data().content || "";
    const cleaned = stripEmojis(original);
    if (cleaned === original || sanitizingIds.has(d.id)) continue;
    sanitizingIds.add(d.id);
    try {
      await updateDoc(doc(db, "notes", d.id), { content: cleaned });
    } catch (e) { console.error("sanitize 실패", d.id, e); }
    finally { sanitizingIds.delete(d.id); }
  }
}

onSnapshot(q, (snap) => {
  notes = snap.docs.map((d) => {
    const data = d.data();
    return { id: d.id, ...data, content: stripEmojis(data.content || "") };
  });
  render();
  sanitizeExisting(snap.docs);   // 화면은 즉시 정제, 저장소도 영구 정제
});
```

**핵심 포인트**:
- `notes` 매핑에서 즉시 strip → 첫 렌더부터 깨끗한 화면 (Firestore 왕복 기다리지 않음).
- `sanitizeExisting`은 비동기로 백그라운드 실행 → 사용자 응답성에 영향 없음.
- `sanitizingIds` 가드 → 자기 writeback이 다시 snapshot을 깨워 무한 루프 도는 것 방지. 그리고 두 snapshot이 겹쳐 같은 doc을 두 번 update 하는 race도 차단.
- writeback이 실패해도 화면 strip은 살아있음 → degraded mode로 동작.

**다른 저장소 패턴**:

- **localStorage**:
  ```js
  const raw = localStorage.getItem(KEY);
  const items = JSON.parse(raw || "[]").map(x => ({ ...x, content: stripEmojis(x.content) }));
  if (JSON.stringify(items) !== raw) localStorage.setItem(KEY, JSON.stringify(items));
  ```
- **REST GET**: fetch 응답 매핑 단계에서 strip, dirty면 PATCH로 되돌려쓰기 (서버 권한이 있을 때만).
- **IndexedDB**: 트랜잭션 안에서 cursor로 순회하며 dirty 레코드 put.

저장소 쓰기 권한이 없으면 화면 정제만 하고 사용자에게 "표시는 정제했지만 원본 데이터는 그대로입니다" 알린다.

### 7. 커밋 정책

자동 커밋하지 않는다. 변경 요약과 함께 "확인 후 커밋해주세요"로 보고. 사용자가 명시적으로 커밋/푸시 요청하면 그때만.

## 다른 스킬과의 경계

- **[[emoji-stripper]]**: 정적 파일에서 이모지를 한 번 잘라내고 끝. 마크다운/HTML 본문, 코드 주석, 문서 등.
- **emoji-guard (이 스킬)**: 런타임 통합. 코드가 추가되어 앞으로도 계속 막음 + 기존 데이터 정제.

사용자가 "지금만 빼줘"면 stripper, "앞으로도 들어오지 마"면 guard. 둘 다 필요한 경우도 흔하다 — guard만 적용하고 이미 소스코드 상수에 박혀있는 이모지가 있으면 별도로 stripper 호출.

## 트리거 예시

이 스킬을 호출하는 케이스:

- "새 메모에도 이모지 입력 안 되게 해줘"
- "이 input에서 이모지 막아"
- "이모지 차단해줘"
- "emoji 입력 금지"
- "DB에 이미 들어간 이모지도 같이 지워줘" (로드 정제 포함)
- "앞으로 들어오는 댓글에서 이모지 필터링"
- "사용자가 이모지 못 쓰게"

호출하지 않는 케이스:

- "이 마크다운 파일에서 이모지 빼줘" → [[emoji-stripper]]
- "이모지 픽커 추가해줘" (정반대)
- "이 이모지 무슨 뜻이야?" (조사)

## 작업 후 보고

다음 형식으로 짧게:

```
이모지 가드 적용 완료 (<파일경로>:<line>)
- 입력 차단: <input 이름들>
- 저장 방어: <save 핸들러>
- 로드 정제: <load/snapshot 핸들러> (+ 저장소 writeback)
```

빌드 단계가 있으면 빌드 명령도 보고. 없으면 (정적 HTML 등) 새로고침으로 즉시 적용된다고 안내.
