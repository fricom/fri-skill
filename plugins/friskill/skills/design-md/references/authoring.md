# DESIGN.md 작성

없는 프로젝트에 새로 만들 때. **값을 추측하지 않는다** — 이미 있는 소스에서 뽑는다.

## 1. 값의 출처를 먼저 찾는다

우선순위대로 확인한다:

| 출처 | 찾는 방법 |
|---|---|
| Tailwind config | `tailwind.config.{js,ts}` 의 `theme.extend`, 또는 CSS의 `@theme` 블록 |
| CSS 커스텀 프로퍼티 | `grep -rn '^\s*--[a-z-]*:' --include='*.css' --include='*.html'` |
| DTCG tokens.json | `tokens.json`, `design-tokens.json`, `*.tokens.json` |
| Figma Variables | Figma MCP(`get_variable_defs`)가 붙어 있으면 그것. 없으면 사용자에게 export 요청 |
| 문서 산문 | `CLAUDE.md`, 디자인 문서에 hex가 적혀 있는 경우 |
| 코드 하드코딩 | 마지막 수단. `scripts/drift.mjs`를 빈 껍데기 DESIGN.md로 돌려 빈도순 상위를 후보로 삼는다 |

여러 출처가 서로 다른 값을 가리키면 **어느 것이 맞는지 사용자에게 확인한다.** 임의로 하나를 고르면 그 순간부터 틀린 값이 SoT처럼 굳는다.

## 2. 뼈대

```md
---
version: alpha
name: <시스템 이름>
description: <한 줄>
colors:
  primary: "#0059ff"          # 필수. 없으면 에이전트가 임의 생성한다
  on-primary: "#ffffff"
  text-default: "#18181b"
  bg-surface: "#ffffff"
typography:
  h1:
    fontFamily: Pretendard
    fontSize: 3rem
    fontWeight: 700
  body-md:
    fontFamily: Pretendard
    fontSize: 1rem
rounded:
  sm: 4px
  md: 8px
spacing:
  sm: 8px
  md: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
---

## Overview

<이 시스템이 주는 인상. '무엇을 닮았는지'로 쓴다 — 에이전트가 값 사이를 메울 때 쓰는 유일한 근거다.>

## Colors

- **Primary (#0059ff):** <언제 쓰는 색인지. 값이 아니라 역할을 쓴다>

## Typography

## Components
```

프론트매터가 값, 본문이 근거다. **본문에 값을 반복해 적지 않는다** — 두 곳이 어긋나는 순간 어느 쪽이 맞는지 알 수 없다. 본문의 hex는 소제목의 식별용 한 번으로 제한한다.

## 3. 섹션 순서

있는 것만 쓰되, 쓴 것은 이 순서를 지킨다(`section-order` 규칙):

Overview(= Brand & Style) → Colors → Typography → Layout(= Layout & Spacing) → Elevation & Depth → Shapes → Components → Do's and Don'ts

의도적으로 빼는 섹션은 프론트매터 `omitted`에 적는다. 그러면 `missing-sections` info가 조용해진다.

## 4. 컴포넌트 엔트리를 어디까지 넣나

`components`는 **대비 검사가 걸리는 유일한 지점**이다. 배경/글자 쌍이 여기 없으면 `contrast-ratio` 규칙이 아무것도 검사하지 못한다. 따라서:

- 색 조합이 있는 것은 **반드시** 넣는다: 버튼(변형별), 필드, 배지, 알림, 링크
- 상태는 별도 엔트리: `-hover`, `-pressed`, `-disabled`
- 레이아웃 전용 요소(그리드, 컨테이너)는 넣지 않는다 — 검사할 색 쌍이 없다

이것이 `orphaned-tokens` 경고와의 균형점이다. 색 토큰을 정의했다면 그 색을 쓰는 컴포넌트 엔트리도 있어야 검수가 성립한다.

## 5. 작성 후 즉시

```bash
npx @google/design.md lint DESIGN.md
```

에러 0을 만든 뒤 사용자에게 보고한다. 경고는 남아 있어도 되지만 **각 경고가 왜 남았는지 설명할 수 있어야 한다.**

## 흔한 실수

- **모드를 표현하려 시도** — Dark 값을 `colors.text-default-dark` 같은 이름으로 우겨넣는 것. 동작은 하지만 에이전트가 모드로 인식하지 못하고 그냥 다른 색으로 본다. 모드가 필요하면 파일을 분리하거나(`DESIGN.md`, `DESIGN.dark.md`) 본문에 서술한다.
- **커스텀 축 키 추가** — `density:`, `elevation:` 등은 export에서 사라진다. `spacing`/`rounded`로 흡수할 수 있으면 흡수하고, 안 되면 산문으로 쓴다.
- **`primary` 누락** — 이름을 `brand`나 `accent`로만 두는 경우. `missing-primary` 경고가 뜨고 에이전트가 primary를 임의 생성한다. `primary`라는 이름을 반드시 하나 둔다.
- **본문에 값 중복** — 프론트매터를 고치고 본문을 안 고쳐서 문서가 스스로 모순되는 상태. 본문은 역할만 쓴다.
