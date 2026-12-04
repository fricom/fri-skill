# fri-skill

UI/UX 디자인과 프론트엔드 작업을 위한 Codex·Claude Code 스킬 묶음. 총 31개.

## 다른 컴퓨터에서 설치

Python 3.9+와 Git이 필요하다. 저장소에 고정된 원본이 들어 있으므로 설치 시 외부 스킬을 다시 다운로드하지 않는다.

```bash
git clone https://github.com/fricom/fri-skill.git
cd fri-skill
python3 scripts/install.py
```

기본 경로는 `~/.codex/skills`이며 `CODEX_HOME`도 따른다. 설치 후 새 Codex 세션에서 사용한다. 바뀌는 기존 파일은 `~/.codex/fri-skill-backups/`에 백업하고, 같은 파일은 건드리지 않는다. 저장소에 없는 기존 스킬은 유지한다. 다른 경로는 `--target /path/to/skills`로 지정한다.

업데이트와 설치 내용 검증:

```bash
git pull --ff-only
python3 scripts/install.py
python3 scripts/install.py --check
```

Motiscope 실행 도구도 `~/.codex/fri-skill-tools/motiscope`에 설치된다. 셸에서 사용하려면 `export PATH="$HOME/.codex/bin:$PATH"`를 적용한다. 영상 분석에는 `ffmpeg`와 `ffprobe`가 필요하다(macOS: `brew install ffmpeg`, Debian/Ubuntu: `sudo apt install ffmpeg`). 설치 스크립트는 시스템 패키지나 셸 설정을 자동 변경하지 않는다.

Motion 기본 지침은 서버 없이 사용할 수 있다. 실시간 검색은 [공식 AI Kit 설치 안내](https://motion.dev/docs/ai-kit-install)에 따라 `npx motion-ai`로 연결한다. Motion+는 별도 계정 권한이 필요하며 유료 자산·인증정보는 이 저장소에 포함하지 않는다.

## 폴더 구성

| 폴더 | 구성 |
|---|---|
| `plugins/friskill` | 기존 스킬 6개, 기존 호출 유지 |
| `plugins/friskill-motion` | 모션 스킬 16개 + Motiscope 실행 도구 |
| `plugins/friskill-design` | 디자인·네이티브 UX 스킬 9개 |

[모션 스킬 선택 안내](docs/motion/README.md) · [출처·스크린샷 대응](docs/design/sources.md) · [고정 버전](sources.lock.json)

Claude Code에서는 마켓플레이스 등록 후 필요한 묶음을 설치한다.

```text
/plugin marketplace add fricom/fri-skill
/plugin install friskill@friskill
/plugin install friskill-motion@friskill
/plugin install friskill-design@friskill
```

Codex에서는 `$animate`, `$motion`, `$motiscope-analyze`처럼 사용하며, 자연어 요청에 맞는 스킬도 자동 선택된다. Claude에서 Motiscope를 사용해도 CLI는 위 Python 설치 스크립트로 설치해야 한다.

## 기존 스킬 6개

| 스킬 | 하는 일 | 실행 자산 |
|---|---|---|
| `design` | UX 설계 스펙 — Problem Framing → User Flow → 시나리오(성공/엣지/실패) → IA → Screen Specs(Figma-ready) → 인터랙션 → 접근성 → 카피 → Open Questions 10개 섹션 | — |
| `design-md` | DESIGN.md 토큰 검수 — lint / drift(코드 대조) / diff(회귀 게이트) / export(Tailwind·DTCG) | `scripts/drift.mjs` |
| `figma-sot-check` | Figma Variables(SoT) ↔ 코드 토큰 값 대조. `var()` 체인 해석, 이름 규칙 alias 흡수, 모드 차이와 실제 drift 구분 | `scripts/compare.mjs` |
| `dialog-motion` | 다이얼로그·모달·시트·팝오버 열림/닫힘 모션. 바닐라 `<dialog>`와 React(Radix·Framer) 양쪽 | `references/vanilla.md` `react.md` `demo.html` |
| `emoji-guard` | 이모지 입력 차단 런타임 게이트 + 기존 저장 데이터 정제 (Firestore·localStorage·REST·IndexedDB) | — |
| `emoji-stripper` | 정적 파일에서 이모지 일괄 제거 | `scripts/strip_emojis.py` |

`design-md` ↔ `figma-sot-check` 는 SoT가 어디냐로 갈린다 — 전자는 DESIGN.md가 원본일 때, 후자는 Figma가 원본일 때.
`emoji-guard` ↔ `emoji-stripper` 는 런타임 게이트냐 정적 정리냐로 갈린다.

## 설치

```
/plugin marketplace add fricom/fri-skill
/plugin install friskill@friskill
```

로컬에서 쓸 때는 이 저장소 경로를 마켓플레이스로 등록한다.

```
/plugin marketplace add /path/to/fri-skill
```

## 호출

```
/friskill:design            /friskill:design-md
/friskill:figma-sot-check   /friskill:dialog-motion
/friskill:emoji-guard       /friskill:emoji-stripper
```

슬래시 없이 자연어로도 시동된다. 각 `SKILL.md` 의 `description` 에 트리거 문구가 들어 있다 — "토큰 검수해줘", "모달 애니메이션", "이모티콘" 등.

## 함께 쓰는 외부 스킬·플러그인

friskill과 같이 쓰는 남의 스킬은 사본을 두지 않고 출처와 설치 명령만 적는다. 새 PC에서는 아래를 위에서부터 실행하면 같은 환경이 된다. 업데이트는 맨 아래 명령으로 한 번에 받는다.

### 스킬 (`npx skills`)

| 스킬 | 출처 |
|---|---|
| `find-skills` | [vercel-labs/skills](https://github.com/vercel-labs/skills) |
| `frontend-design` `docx` `pdf` `xlsx` | [anthropics/skills](https://github.com/anthropics/skills) |
| `web-design-guidelines` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) |
| `extract-design-system` | [arvindrk/extract-design-system](https://github.com/arvindrk/extract-design-system) |
| `accessibility` | [addyosmani/web-quality-skills](https://github.com/addyosmani/web-quality-skills) |
| `animate` `prototype` `apple-design` `review-animations` | [emilkowalski/skills](https://github.com/emilkowalski/skills) |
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
npx skills add emilkowalski/skills -g -y -s animate prototype apple-design review-animations
npx skills add heygen-com/hyperframes -g -y -s hyperframes hyperframes-cli hyperframes-registry figma media-use
npx skills add stablyai/orca -g -y -s computer-use orchestration
npx skills add higgsfield-ai/skills -g -y -s higgsfield-brandkit higgsfield-generate higgsfield-marketplace-cards higgsfield-product-photoshoot higgsfield-soul-id higgsfield-video-explainer higgsfield-websites higgsfield-youtube-thumbnail
npx skills add CloudAI-X/threejs-skills -g -y -s threejs-performance
```

### CLI에 딸린 스킬

| 스킬 | 설치 |
|---|---|
| `agent-browser` | `npm i -g agent-browser && agent-browser install` — 스킬은 CLI에 포함돼 버전이 함께 간다 |
| `higgsfield-*` 실행용 CLI | `npm i -g @higgsfield/cli` 후 `higgsfield auth login` |

### 플러그인 (Claude Code 안에서)

```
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

MIT
