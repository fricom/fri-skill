# fri-skill

UI/UX 디자인과 프론트엔드 작업을 위한 Claude Code 스킬 묶음.

절차보다 **판단 기준과 함정**에 무게를 둔다. 무엇을 하는지는 스크립트가 알고, 문서는 어디서 틀리기 쉬운지를 담는다.

이 저장소에는 직접 만든 스킬만 둔다. 같이 쓰는 남의 스킬은 사본 대신 출처와 설치 명령을 [함께 쓰는 외부 스킬·플러그인](#함께-쓰는-외부-스킬플러그인)에 적는다. 예외는 원 저장소에서 삭제돼 다시 받을 수 없는 스킬뿐이다(`vendor/`).

## 스킬 9개

| 스킬 | 하는 일 | 실행 자산 |
|---|---|---|
| `design` | UX 설계 스펙 — Problem Framing → User Flow → 시나리오(성공/엣지/실패) → IA → Screen Specs(Figma-ready) → 인터랙션 → 접근성 → 카피 → Open Questions 10개 섹션 | — |
| `design-md` | DESIGN.md 토큰 검수 — lint / drift(코드 대조) / diff(회귀 게이트) / export(Tailwind·DTCG) | `scripts/drift.mjs` |
| `figma-sot-check` | Figma Variables(SoT) ↔ 코드 토큰 값 대조. `var()` 체인 해석, 이름 규칙 alias 흡수, 모드 차이와 실제 drift 구분 | `scripts/compare.mjs` |
| `dialog-motion` | 다이얼로그·모달·시트·팝오버 열림/닫힘 모션. 바닐라 `<dialog>`와 React(Radix·Framer) 양쪽 | `references/vanilla.md` `react.md` `demo.html` |
| `emoji-guard` | 이모지 입력 차단 런타임 게이트 + 기존 저장 데이터 정제 (Firestore·localStorage·REST·IndexedDB) | — |
| `emoji-stripper` | 정적 파일에서 이모지 일괄 제거 | `scripts/strip_emojis.py` |
| `design-references` | Savee·Cosmos·Designspiration에서 레퍼런스를 조사해 무드보드 방향·색 역할 정리 | — |
| `motion-showcase` | Animos를 참고한 쇼케이스·포트폴리오 영상 모션 설계 | — |
| `originkit-components` | Originkit 효과·애니메이션 컴포넌트를 기존 프로젝트에 통합 | — |

`design-md` ↔ `figma-sot-check` 는 SoT가 어디냐로 갈린다 — 전자는 DESIGN.md가 원본일 때, 후자는 Figma가 원본일 때.
`emoji-guard` ↔ `emoji-stripper` 는 런타임 게이트냐 정적 정리냐로 갈린다.
모션 스킬이 여럿이라 고르는 기준은 [모션 스킬 안내](docs/motion/README.md)에 따로 정리했다.

## 설치

Claude Code:

```
/plugin marketplace add fricom/fri-skill
/plugin install friskill@friskill
```

로컬에서 쓸 때는 이 저장소 경로를 마켓플레이스로 등록한다.

```
/plugin marketplace add /path/to/fri-skill
```

Codex 등 다른 에이전트:

```sh
npx skills add fricom/fri-skill -g -y -a codex
```

## 호출

```
/friskill:design            /friskill:design-md
/friskill:figma-sot-check   /friskill:dialog-motion
/friskill:emoji-guard       /friskill:emoji-stripper
/friskill:design-references /friskill:motion-showcase
/friskill:originkit-components
```

슬래시 없이 자연어로도 시동된다. 각 `SKILL.md` 의 `description` 에 트리거 문구가 들어 있다 — "토큰 검수해줘", "모달 애니메이션", "이모티콘" 등.

## 함께 쓰는 외부 스킬·플러그인

새 PC에서는 아래를 위에서부터 실행하면 같은 환경이 된다. 업데이트는 맨 아래 명령으로 한 번에 받는다. Codex에도 깔려면 `npx skills` 명령마다 `-a claude-code codex`를 붙인다.

### 스킬 (`npx skills`)

| 스킬 | 출처 |
|---|---|
| `find-skills` | [vercel-labs/skills](https://github.com/vercel-labs/skills) |
| `frontend-design` `docx` `pdf` `xlsx` | [anthropics/skills](https://github.com/anthropics/skills) |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| `extract-design-system` | [arvindrk/extract-design-system](https://github.com/arvindrk/extract-design-system) |
| `accessibility` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) |
| 모션 9종 `animate` `animate-expo` `animation-performance` `animation-vocabulary` `choreograph` `find-animation-opportunities` `improve-animations` `remove-animations` `review-animations` | [emilkowalski/skills](https://github.com/emilkowalski/skills) |
| 디자인 8종 `apple-design` `ask-sonner` `break-ui` `emil-design-eng` `mobile-native` `pick-ui-library` `prototype` `write-swift` | [emilkowalski/skills](https://github.com/emilkowalski/skills) |
| `css-spring` `performance-audit` `transition-preview` | [motiondivision/ai-kit](https://github.com/motiondivision/ai-kit) (Motion 공식) |
| `hyperframes` `hyperframes-cli` `hyperframes-registry` `figma` `media-use` | [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) |
| `computer-use` `orchestration` | [stablyai/orca](https://github.com/stablyai/orca) |
| `higgsfield-*` 8종 | [higgsfield-ai/skills](https://github.com/higgsfield-ai/skills) |
| `threejs-performance` | [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills) |

```sh
npx skills add vercel-labs/skills -g -y -s find-skills
npx skills add anthropics/skills -g -y -s frontend-design docx pdf xlsx
npx skills add vercel-labs/agent-skills -g -y -s web-design-guidelines
npx skills add nextlevelbuilder/ui-ux-pro-max-skill -g -y -s ui-ux-pro-max
npx skills add arvindrk/extract-design-system -g -y -s extract-design-system
npx skills add addyosmani/web-quality-skills -g -y -s accessibility
npx skills add emilkowalski/skills -g -y -s animate animate-expo animation-performance animation-vocabulary choreograph find-animation-opportunities improve-animations remove-animations review-animations
npx skills add emilkowalski/skills -g -y -s apple-design ask-sonner break-ui emil-design-eng mobile-native pick-ui-library prototype write-swift
npx skills add motiondivision/ai-kit -g -y -s css-spring performance-audit transition-preview
npx skills add heygen-com/hyperframes -g -y -s hyperframes hyperframes-cli hyperframes-registry figma media-use
npx skills add stablyai/orca -g -y -s computer-use orchestration
npx skills add higgsfield-ai/skills -g -y -s higgsfield-brandkit higgsfield-generate higgsfield-marketplace-cards higgsfield-product-photoshoot higgsfield-soul-id higgsfield-video-explainer higgsfield-websites higgsfield-youtube-thumbnail
npx skills add CloudAI-X/threejs-skills -g -y -s threejs-performance
```

Motion ai-kit의 `animate`는 emilkowalski의 `animate`와 이름이 겹쳐서 받지 않는다. Motion 문서 실시간 검색은 [공식 AI Kit 안내](https://motion.dev/docs/ai-kit-install)대로 `npx motion-ai`로 연결한다.

### CLI에 딸린 스킬

| 스킬 | 설치 |
|---|---|
| `agent-browser` | `npm i -g agent-browser && agent-browser install` — 스킬은 CLI에 포함돼 버전이 함께 간다 |
| `higgsfield-*` 실행용 CLI | `npm i -g @higgsfield/cli` 후 `higgsfield auth login` |

### 플러그인 (Claude Code 안에서)

```
/plugin marketplace add KumarSashank/motiscope
/plugin install motiscope@motiscope
/plugin marketplace add Yeachan-Heo/oh-my-claudecode
/plugin install oh-my-claudecode@omc
/plugin marketplace add phuryn/pm-skills
/plugin install pm-toolkit@pm-skills            # pm-* 9종 각각 설치
/plugin marketplace add guillaumemeyer/watermarks-remover
/plugin install watermarks-remover@watermarks-remover
/plugin marketplace add snflkd/fluent-korean
/plugin install fluent-korean@fluent-korean
/plugin marketplace add brandonnoh/woojoo-magic
/plugin install wj-magic@woojoo-magic
/plugin install skill-creator@claude-plugins-official
/plugin install vercel@claude-plugins-official
```

pm-skills 9종: `pm-toolkit` `pm-product-strategy` `pm-product-discovery` `pm-market-research` `pm-data-analytics` `pm-marketing-growth` `pm-go-to-market` `pm-execution` `pm-ai-shipping`.

Motiscope(녹화 영상에서 모션 타이밍·이징 측정)는 플러그인에 CLI가 포함된다. Codex 등에서는 [원 저장소 안내](https://github.com/KumarSashank/motiscope#install)대로 CLI를 설치한 뒤 `motiscope install codex`를 실행한다. 영상 분석에는 `ffmpeg`가 필요하다(`brew install ffmpeg`).

### 업데이트

```sh
npx skills update -g -y                 # npx skills로 설치한 스킬 전부
npm i -g agent-browser@latest @higgsfield/cli@latest
claude plugin marketplace update        # 마켓플레이스 목록 갱신 후
claude plugin update <plugin@marketplace>   # 플러그인별로
```

### 출처에서 사라진 스킬 (`vendor/`)

원 저장소에서 삭제돼 다시 설치할 수 없는 스킬만 사본을 둔다. 원본 라이선스를 같은 폴더에 함께 둔다.

| 스킬 | 원 출처 | 비고 |
|---|---|---|
| `brandkit` | Leonxlnx/taste-skill (MIT), 2026-10-19 원본에서 삭제 | 브랜드 시안 보드용 프롬프트 스킬 |

```sh
ln -s ~/projects/Skills/fri-skill/vendor/brandkit ~/.claude/skills/brandkit
```

이 폴더는 friskill 플러그인에 포함되지 않는다. 위 링크로 따로 연결한다.

## 설계 원칙

- **자동 커밋하지 않는다.** 변경 요약을 보고하고 확인을 받는다.
- **값을 추측하지 않는다.** 실제 소스(CSS 변수, Figma Variables, Tailwind config)에서 뽑고, 근거가 없으면 비워두고 묻는다.
- **어느 쪽이 맞는지 스스로 정하지 않는다.** 코드와 디자인이 어긋나면 방향을 사용자에게 묻는다.

## 라이선스

MIT. `vendor/` 아래 사본은 각 폴더의 원본 라이선스를 따른다.
