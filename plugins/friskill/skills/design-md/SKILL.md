---
name: design-md
description: DESIGN.md(Google design.md 포맷)로 디자인 시스템·토큰을 검수한다. 토큰 참조 깨짐, WCAG 대비 미달, 고아 토큰, 섹션 순서를 lint로 잡고, 두 버전 사이 토큰 회귀를 diff로 막고, DESIGN.md에 없는 색이 코드에 박혀 있는 drift를 대조하고, Tailwind·DTCG로 export한다. 사용자가 "디자인 시스템 검수", "토큰 검수해줘", "DESIGN.md", "design.md", "대비 확인해줘", "WCAG 대비", "토큰 회귀", "drift 확인", "하드코딩된 색 찾아줘", "디자인 토큰 export", "토큰 파일 만들어줘" 같은 표현을 쓰면 이 스킬을 사용한다. 새 UI를 디자인하거나 화면을 만드는 요청은 이 스킬이 아니다 — 이건 이미 있는 토큰 체계를 검사하고 문서화하는 쪽이다.
---

# DESIGN.md 검수

`@google/design.md` CLI(포맷 `alpha`)를 축으로 디자인 토큰을 검사한다. CLI가 하는 것과 **CLI가 못 해서 이 스킬이 채우는 것**을 구분하는 게 요점이다.

| 검사 | 수단 | 잡는 것 |
|---|---|---|
| 구조·대비 | `lint` | 깨진 참조, WCAG AA 미달, 고아 토큰, 섹션 순서 |
| 회귀 | `diff` | 두 버전 사이 토큰 추가/삭제/변경, 경고 증가 |
| **코드 drift** | `scripts/drift.mjs` | **DESIGN.md에 없는 색이 코드에 하드코딩된 지점** |
| 배포 | `export` | Tailwind v3/v4, DTCG(W3C) |

`lint`는 DESIGN.md **파일 안**만 본다. 실제 코드가 그 토큰을 쓰는지는 보지 않는다 — 그래서 drift 대조가 별도로 필요하다. 검수 요청에는 **두 개를 같이 돌린다.**

## 0. 사전 확인

```bash
ls DESIGN.md **/DESIGN.md 2>/dev/null
```

- **있으면** → 1번으로.
- **없으면** → 먼저 만들어야 한다. `references/authoring.md`를 읽고 진행한다. 값을 추측해서 채우지 않는다 — 기존 CSS 변수, Figma Variables, Tailwind config 등 **실제 소스에서 뽑는다.** 근거가 없는 값은 비워두고 사용자에게 묻는다.

CLI 실행은 설치 없이:

```bash
npx @google/design.md lint DESIGN.md
```

`npm error EACCES ... _cacache` 가 나면 npm 캐시에 쓸 권한이 없는 환경이다. `npm_config_cache`를 쓰기 가능한 경로로 지정해 우회한다:

```bash
npm_config_cache="$PWD/.npmcache" npx -y @google/design.md lint DESIGN.md
```

## 1. lint — 구조와 대비

```bash
npx @google/design.md lint DESIGN.md
```

JSON이 나온다. 에러가 있으면 exit 1. **findings를 그대로 사용자에게 붙여넣지 말고**, 각 항목을 무엇을 고쳐야 하는지로 번역한다:

| rule | severity | 실제로 해야 할 일 |
|---|---|---|
| `broken-ref` | error | `{colors.x}`가 실제 토큰을 가리키게 고친다. **스키마에 없는 커스텀 키를 참조해도 이 에러가 난다** (5번 참조) |
| `contrast-ratio` | warning | 컴포넌트의 배경/글자 쌍이 4.5:1 미달. hue는 두고 명도만 옮긴다 — 색상 자체를 바꾸면 아이덴티티가 흔들린다 |
| `missing-primary` | warning | `primary` 색이 없으면 에이전트가 임의로 만들어낸다. 반드시 정의한다 |
| `missing-typography` | warning | 타이포가 없으면 에이전트가 기본 폰트를 쓴다 |
| `orphaned-tokens` | warning | 컴포넌트가 참조하지 않는 색. **디자인 시스템에서는 정상인 경우가 많다** — 아래 주의 참조 |
| `section-order` | warning | 본문 `##` 섹션을 정해진 순서로 옮긴다: Overview → Colors → Typography → Layout → Elevation & Depth → Shapes → Components → Do's and Don'ts |
| `unknown-key` | warning | `colours:` 같은 오타. 고친다 |
| `token-like-ignored` | warning | 스키마 밖 키에 토큰 같은 값이 들어 있다 = **export에서 조용히 사라진다** (5번) |
| `token-summary` / `missing-sections` / `omitted-rules` | info | 보고만 |

**`orphaned-tokens` 주의**: semantic 레이어가 컴포넌트 목록보다 넓은 건 정상적인 설계다. 이 경고를 없애려고 억지로 컴포넌트를 만들지 않는다. 의도된 것이면 본문에 그 이유를 적고 경고를 남긴 채 사용자에게 "노이즈이므로 무시" 라고 보고한다. 반대로 **쓰지도 않을 색을 늘려온 흔적**이면 지우는 게 맞다 — 어느 쪽인지는 코드를 보고 판단한다(2번의 drift 결과가 근거가 된다).

## 2. drift — 코드와의 대조

lint를 통과해도 코드가 토큰을 안 쓰면 의미가 없다. 이쪽이 검수의 실익이다.

```bash
node ~/.claude/skills/design-md/scripts/drift.mjs DESIGN.md . --top 30
```

DESIGN.md의 색 토큰(CLI export에서 추출)과 소스의 색 리터럴을 대조해, **DESIGN.md에 없는 hex**를 빈도순으로 보고한다. 하드코딩된 색이 하나라도 있으면 exit 1.

```json
{
  "scanned": { "files": 17, "tokens": 8 },
  "matched": 140,
  "unknown": [ { "hex": "#3d82ff", "count": 25, "sites": ["a.html:12", "b.css:40"] } ],
  "summary": { "unknownValues": 209, "unknownOccurrences": 913, "listed": 30, "omittedFromList": 179 }
}
```

**첫 실행에서 unknown이 수백 개 나오는 건 정상이다.** 목표는 0이 아니라 분류다:

1. **빈도 상위** — 여러 파일에 반복되는 값은 거의 항상 **누락된 토큰**이다. DESIGN.md에 추가한다.
2. **기존 토큰의 근접값** — `#0059ff`가 토큰인데 코드에 `#0058ff`가 있으면 오타이거나 눈대중으로 찍은 값이다. 코드를 토큰 값으로 고친다.
3. **1회성 꼬리** — 차트 시리즈, 일러스트, 외부 벤더 색. 토큰화 대상이 아니면 그대로 둔다. 다만 **왜 대상이 아닌지**를 보고에 남긴다.

`--top`은 목록 길이만 자른다. `omittedFromList`가 0이 아니면 **보고에 그 숫자를 반드시 적는다** — 상위 30개만 보고 "전부 확인했다"고 말하지 않는다.

한계를 알고 쓴다: hex 리터럴만 본다. `rgb()`·`hsl()`·`oklch()`·색 이름은 못 잡고, `url(#gradient)` 같은 줄은 걸러내지만 오탐이 남을 수 있다. `oklch`를 쓰는 프로젝트라면 이 스크립트로는 부족하니 그 사실을 밝힌다.

## 3. diff — 회귀 게이트

```bash
npx @google/design.md diff DESIGN.md DESIGN-v2.md
```

토큰별 added/removed/modified와 경고 증감을 낸다. 회귀면 exit 1. 활용:

- **PR 게이트** — 변경 전 파일을 `git show HEAD:DESIGN.md`로 뽑아 현재와 비교
- **pre-commit** — 토큰 삭제가 조용히 들어가는 것을 막는다

```bash
git show HEAD:DESIGN.md > /tmp/before.md && npx @google/design.md diff /tmp/before.md DESIGN.md
```

CI 스텝을 요청받으면 위 두 명령(`lint`, `diff`)과 drift 스크립트를 한 job에 넣는다. 세 개 모두 실패 시 exit 1이므로 별도 판정 로직이 필요 없다.

## 4. export — 코드로 내보내기

```bash
npx @google/design.md export --format css-tailwind DESIGN.md > theme.css   # Tailwind v4 @theme
npx @google/design.md export --format json-tailwind DESIGN.md              # Tailwind v3 theme.extend
npx @google/design.md export --format dtcg DESIGN.md > tokens.json         # W3C DTCG
```

`export`는 lint 결과와 무관하게 성공한다(exit 0). **게이트는 `lint`가 담당하므로 export 전에 lint를 먼저 돌린다.** 에러가 있는 파일을 export하면 깨진 참조가 조용히 빠진 산출물이 나온다.

기존에 손으로 관리하던 토큰 파일이 있으면 **덮어쓰기 전에 diff를 보여주고 확인을 받는다.**

## 5. 스키마 한계 — 먼저 확인할 것

DESIGN.md 스키마는 `colors` / `typography` / `rounded` / `spacing` / `components` **평면 한 벌**이다. 실측으로 확인된 제약:

- **모드·테마 개념이 없다.** 스펙에 `mode`/`dark`/`theme`이 없다. Light/Dark, 브랜드별 테마를 한 파일에 표현할 수 없다.
- **커스텀 축을 실을 수 없다.** `density:`, `shape:` 같은 키를 넣으면 `token-like-ignored` 경고가 나고 **export에서 값이 사라진다.** `{shape.soft}`로 참조하면 `broken-ref` **에러**다.
- 컴포넌트 속성은 `backgroundColor`, `textColor`, `typography`, `rounded`, `padding`, `size`, `height`, `width` 뿐이다. 상태는 `button-primary-hover`처럼 **별도 엔트리**로 쓴다.
- 포맷 버전이 `alpha`다.

**따라서 모드나 추가 축을 가진 프로젝트에서는 DESIGN.md를 SoT로 만들지 않는다.** 원래 SoT(Figma Variables, tokens.json 등)는 그대로 두고, DESIGN.md는 **기본 모드 한 벌을 뽑아낸 파생 산출물** — 에이전트와 코드 레인에 넘기는 브리핑 파일로 위치시킨다. 표현 못 하는 축은 토큰이 아니라 **본문 산문**에 서술한다.

사용자가 DESIGN.md를 SoT로 쓰려고 하면 이 제약을 먼저 알린다. 나중에 발견하면 두 곳에서 토큰을 관리하는 상태가 되어 있다.

## 6. spec 주입

다른 에이전트에게 DESIGN.md를 쓰게 할 때 스펙 본문을 프롬프트에 넣는다:

```bash
npx @google/design.md spec              # 스펙 마크다운
npx @google/design.md spec --rules      # + 린팅 규칙 표
```

## 보고 형식

```
DESIGN.md 검수 (<파일경로>)
- lint: 에러 <n> / 경고 <n>  → <고쳐야 할 것 / 무시해도 되는 것>
- drift: 토큰 <n>개 대비 미등록 색 <n>종 <n>회 (상위 <n>종만 목록, <n>종 생략)
  · 누락 토큰 후보: <hex> (<n>회)
  · 오타·근접값: <hex> → <토큰명>
  · 토큰화 대상 아님: <이유>
- 스키마 한계 영향: <모드/축 관련 해당 사항, 없으면 '없음'>
- 미확인: <돌리지 못한 검사와 이유>
```

토큰 값을 고칠 때는 **자동으로 커밋하지 않는다.** 색을 바꾸는 것은 디자인 결정이므로 변경 목록을 보여주고 승인을 받는다.
