# fri-skill

UI/UX 디자인과 프론트엔드 작업을 위한 Claude Code 스킬 묶음.

절차보다 **판단 기준과 함정**에 무게를 둔다. 무엇을 하는지는 스크립트가 알고, 문서는 어디서 틀리기 쉬운지를 담는다.

## 스킬 6개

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

## 설계 원칙

- **자동 커밋하지 않는다.** 변경 요약을 보고하고 확인을 받는다.
- **값을 추측하지 않는다.** 실제 소스(CSS 변수, Figma Variables, Tailwind config)에서 뽑고, 근거가 없으면 비워두고 묻는다.
- **어느 쪽이 맞는지 스스로 정하지 않는다.** 코드와 디자인이 어긋나면 방향을 사용자에게 묻는다.

## 라이선스

MIT
