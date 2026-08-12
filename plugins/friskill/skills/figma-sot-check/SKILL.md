---
name: figma-sot-check
description: Figma Variables를 SoT(단일 원본)로 두는 프로젝트에서, Figma의 실제 토큰 값과 코드의 토큰 값이 어긋난 지점을 찾는다. var() 참조 체인을 끝까지 풀어 최종값으로 대조하고, 이름 규칙 차이(label vs fg 등)를 alias로 흡수하며, 모드(Light/Dark, 브랜드, Density) 해석 차이와 진짜 drift를 구분한다. 사용자가 "Figma랑 코드 값 맞는지 확인해줘", "SoT 대조", "토큰 drift", "Figma 변수랑 비교", "디자인 시스템 검수", "피그마 값 가져와서 확인", "토큰이 어긋난 것 같아" 같은 표현을 쓰면 이 스킬을 사용한다. Figma가 SoT가 아니거나 DESIGN.md 파일 자체를 검사하는 요청은 [[design-md]]가 담당한다.
---

# Figma SoT 대조

DESIGN.md나 tokens.json을 검사하는 것은 **파생본**을 검사하는 것이다. 이 스킬은 **원본**을 본다 — Figma Variables에서 값을 직접 읽어 코드와 맞춰본다. 그리고 DESIGN.md가 표현하지 못하는 **모드(Light/Dark, 브랜드, Density)가 여기서는 살아 있다.**

## 1. 조회 대상 확보

`get_variable_defs`는 **노드 단위**다. fileKey와 nodeId가 둘 다 필요하고 추측하면 안 된다.

- **프로젝트에 상태 파일이 있으면 거기서** — 예: `dsl-figma-state.json`의 `libraryFileKey`, `components.Button.setId`, `collections.*` 모드 ID
- **없으면 Figma URL에서**: `figma.com/design/<fileKey>/<name>?node-id=16-2` → fileKey, nodeId `16:2`
- **URL에 `node-id`가 없으면 사용자에게 노드 URL을 요청한다.** 빈 값이나 추측한 nodeId로 호출하지 않는다

컴포넌트 세트 노드를 조회하는 것이 가장 효율적이다 — 그 컴포넌트가 실제로 바인딩한 토큰만 나오므로 노이즈가 없다.

## 2. 모드 함정 — 판정 전에 반드시 배제할 것

**`get_variable_defs`는 그 노드에 적용된 모드로 resolve된 값을 준다.** 이것을 모르고 대조하면 오진한다.

- 값이 **한두 개만** 다르면 → 진짜 drift일 가능성이 높다
- 값이 **계열째로 통째로** 다르면 (예: primary 계열 전체가 다른 색조) → **거의 항상 모드/브랜드 해석 차이다.** 그 노드가 어느 브랜드 모드·Light/Dark로 놓여 있는지 먼저 확인한다
- 모드별로 비교하려면 **각 모드가 적용된 노드를 각각 조회한다.** 한 번의 호출로 여러 모드를 얻을 수 없다

이 구분을 하지 않고 "drift 10건 발견"이라고 보고하면 안 된다. 모드 차이를 배제한 뒤에 남는 것만 drift다.

## 3. 양쪽 값을 평면 JSON으로

**SoT 쪽** — `get_variable_defs` 출력을 그대로 `sot.json`으로 저장한다. 키가 `var(--action-primary-bg)`나 `radius/lg` 형태여도 스크립트가 정규화한다.

**코드 쪽** — `{ 토큰명: 값 }` 평면 객체로 `code.json`을 만든다. 출처는 프로젝트에 따라:

| 출처 | 뽑는 방법 |
|---|---|
| CSS 커스텀 프로퍼티 | `:root` 블록의 `--x: y` 쌍 |
| JS 토큰 객체 | `TOKENS`, `theme.ts` 등의 리터럴 |
| Tailwind | `tailwind.config` 의 `theme.extend`, 또는 `@theme` 블록 |

**`var(--other)` 참조는 풀지 말고 그대로 넣는다.** 스크립트가 체인을 끝까지 해석한다 — 그게 이 대조의 핵심이다. 코드는 `var(--brand-600)`처럼 참조로 쓰고 Figma는 최종값을 주기 때문에, 참조를 풀지 않으면 전부 불일치로 나온다.

모드가 있는 코드(예: `semantic.Light` / `semantic.Dark`)라면 **비교할 모드 하나만 골라 평탄화한다.** 두 모드를 한 객체에 합치면 나중에 정의된 쪽이 앞을 덮어써서 조용히 틀린 대조가 된다.

## 4. 이름 규칙 차이는 alias로

Figma와 코드가 같은 것을 다르게 부르는 일이 흔하다. `alias.json`에 `{ "코드쪽": "SoT쪽" }`으로 적는다:

```json
{
  "action-primary-fg": "action-primary-label",
  "action-secondary-fg": "action-secondary-label",
  "action-ghost-fg": "action-ghost-label"
}
```

이름 불일치를 alias로 덮고 끝내지 않는다. **이름이 갈린 것 자체가 보고할 사항이다** — 한쪽 규칙으로 통일하는 게 근본 해결이고, alias는 그때까지의 임시 다리다.

## 5. 대조 실행

```bash
node ~/.claude/skills/figma-sot-check/scripts/compare.mjs sot.json code.json alias.json
```

값이 어긋난 토큰이 있으면 exit 1. 결과 세 갈래를 **각각 다르게 해석한다**:

| 항목 | 의미 | 게이트 |
|---|---|---|
| `mismatched` | 양쪽에 있는데 값이 다르다 | **예** — 고쳐야 한다 |
| `onlyInCode` | SoT에 없는 코드 전용 토큰 | 주의 — 로컬에서 만들어낸 값일 수 있다 |
| `onlyInSot` | 코드가 아직 안 쓰는 SoT 토큰 | **아니오** |

`onlyInSot`이 많은 것은 정상이다 — 컴포넌트 하나를 조회했으니 그 컴포넌트가 안 쓰는 토큰은 당연히 코드 쪽 추출 범위 밖이다. **이 숫자를 drift로 보고하지 않는다.**

`onlyInCode`는 반대로 의심한다. primitive 계열(gray, brand ramp)이면 조회 범위 문제지만, 역할 토큰(`action-*`, `field-*`)이 코드에만 있으면 **SoT를 거치지 않고 코드에서 만들어낸 값**이다. 그게 drift의 씨앗이다.

## 6. 어느 쪽이 맞는가

기본은 **SoT가 이긴다** — 그게 SoT를 두는 이유다. 코드를 Figma 값으로 고친다.

예외가 있다. **Figma가 안 밀린 경우** — 디자인 결정이 코드에서 먼저 났고 Figma 반영이 늦은 상황. 이때 코드를 Figma로 되돌리면 결정을 잃는다. 그래서 값을 고치기 전에:

1. 어긋난 토큰 목록과 양쪽 값을 사용자에게 보여준다
2. **어느 쪽이 최신인지 묻는다** — 코드만 보고 판단할 수 없다
3. 방향이 정해진 뒤 고친다. 자동으로 커밋하지 않는다

색 값을 바꾸는 것은 디자인 결정이다. 스크립트가 불일치를 찾는 것과, 어느 값이 옳은지 정하는 것은 다른 일이다.

## 7. 보고 형식

```
Figma SoT 대조 (<fileKey> / node <nodeId>)
- 비교 <n>건: 일치 <n> / 불일치 <n>
- 모드 확인: <조회 노드의 모드> — 계열째 차이가 아니므로 모드 차이 배제 / 또는 모드 차이 의심
- 불일치:
  · <토큰>  SoT <값> vs 코드 <값>
- 코드 전용 역할 토큰: <있으면 목록, SoT를 안 거친 값>
- 이름 규칙 차이: <alias로 흡수한 것, 통일 제안>
- 판정 보류: 어느 쪽이 최신인지 확인 필요
```

## 8. 한계

- **노드 단위 조회다.** 파일 전체 변수를 한 번에 못 가져온다. 컴포넌트별로 돌려야 한다
- **모드 조합을 자동으로 순회하지 못한다.** Light×브랜드×Density를 다 보려면 각 조합이 적용된 노드가 Figma에 실제로 있어야 한다
- `Font(...)` 같은 합성 타이포 값과 gradient(빈 문자열로 옴)는 값 비교에서 제외된다. 타이포는 `font-size`·`line-height` 같은 개별 토큰으로 비교한다
- Figma MCP는 rate limit이 있다. 컴포넌트를 여러 개 돌릴 때 한 번에 몰아치지 않는다

## 관련

- [[design-md]] — DESIGN.md(파생본) 검수, WCAG 대비, Tailwind·DTCG export. SoT가 Figma면 이 스킬이 먼저다
