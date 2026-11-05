# 모션 스킬 안내

모션 관련 신규 스킬은 `plugins/friskill-motion/skills/`에 모았다. 검색기가 각각 발견할 수 있도록 모든 스킬은 `skills/<name>/SKILL.md` 구조를 사용한다. 실행 자산은 `tools/motiscope/`, 사용자 안내는 이 디렉터리로 분리한다.

| 용도 | 스킬 | 선택 기준 |
|---|---|---|
| 제작 | `animate` | 웹 모션 하나를 새로 구현 |
| 네이티브 제작 | `animate-expo` | React Native·Expo의 제스처와 전환 |
| 연출 | `choreograph` | 여러 요소의 순서·겹침·리듬 |
| 명세 | `animation-vocabulary` | 원하는 움직임을 정확한 용어로 정의 |
| 엄격한 검수 | `review-animations` | 구현된 모션의 품질 검토 |
| 개선 계획 | `improve-animations` | 코드베이스 전체의 개선 우선순위 |
| 기회 탐색 | `find-animation-opportunities` | 모션이 도움이 되는 위치 선정 |
| 절제 | `remove-animations` | 불필요한 움직임 제거 |
| 성능 | `animation-performance` | 프레임 저하·레이아웃 비용 개선 |
| 라이브러리 | `motion` | Motion 공식 지침·React·JS·Vue·CSS |
| 영상 측정 | `motiscope-analyze` | 녹화 파일에서 시간·이징·순서 분석 |
| 영상 재현 | `motiscope-recreate` | 측정 결과를 GSAP·CSS·Framer·Lottie로 구현 |
| 페이지 재현 | `motiscope-rebuild-site` | 페이지 탐색 녹화에서 화면 재구성 |
| 도구 진단 | `motiscope-doctor` | ffmpeg·ffprobe 확인 |
| 쇼케이스 | `motion-showcase` | Animos 참고 카드·포트폴리오 장면 |
| 효과 통합 | `originkit-components` | Originkit의 실제 컴포넌트를 프로젝트에 적용 |
| 모달·시트 | `dialog-motion` (기존 `friskill`) | 열림·닫힘 수명주기·포커스·스크롤 락 |

Codex 예시: `$animate 버튼 눌림 모션 구현해줘`, `$choreograph 히어로 등장 순서 정리해줘`, `$motiscope-analyze animations/hero.mp4`.

작업에 해당하는 스킬만 읽는다. 모든 모션 지침을 동시에 적용하지 않는다. 모달처럼 수명주기가 중요한 문제는 `dialog-motion`을 먼저 보고, 일반 타이밍·연출은 관련 제작·검수 스킬을 선택한다.

Motiscope CLI는 `python3 scripts/install.py`로 설치된다. PATH 설정이 없으면 `~/.codex/bin/motiscope doctor --check`처럼 절대 경로로 실행한다. 영상 분석은 ffmpeg 설치 후 가능하다. 정지 스크린샷만으로 원본의 시간·속도·이징을 측정했다고 말하지 않는다.
