# 모션 스킬 안내

모션 스킬은 출처가 여럿이다. 직접 만든 것은 `friskill`에 있고, 나머지는 [README](../../README.md#함께-쓰는-외부-스킬플러그인)의 설치 명령으로 받는다.

| 용도 | 스킬 | 출처 | 선택 기준 |
|---|---|---|---|
| 모달·시트 | `friskill:dialog-motion` | friskill | 열림·닫힘 수명주기·포커스·스크롤 락 |
| 제작 | `animate` | emilkowalski | 웹 모션 하나를 새로 구현 |
| 네이티브 제작 | `animate-expo` | emilkowalski | React Native·Expo의 제스처와 전환 |
| 연출 | `choreograph` | emilkowalski | 여러 요소의 순서·겹침·리듬 |
| 명세 | `animation-vocabulary` | emilkowalski | 원하는 움직임을 정확한 용어로 정의 |
| 엄격한 검수 | `review-animations` | emilkowalski | 구현된 모션의 품질 검토 |
| 개선 계획 | `improve-animations` | emilkowalski | 코드베이스 전체의 개선 우선순위 |
| 기회 탐색 | `find-animation-opportunities` | emilkowalski | 모션이 도움이 되는 위치 선정 |
| 절제 | `remove-animations` | emilkowalski | 불필요한 움직임 제거 |
| 성능 | `animation-performance` | emilkowalski | 프레임 저하·레이아웃 비용 개선 |
| 스프링 | `css-spring` | Motion 공식 | CSS로 스프링 곡선 만들기 |
| 애니메이션 성능 감사 | `performance-audit` | Motion 공식 | 페이지·컴포넌트 애니메이션 성능 채점과 수정. **Motion+ 유료 계정 필요** |
| 전환 미리보기 | `transition-preview` | Motion 공식 | 전환 값 비교·미리보기 |
| 영상 측정·재현 | `motiscope:analyze` `recreate` `rebuild-site` `doctor` | Motiscope 플러그인 | 녹화 파일에서 시간·이징·순서를 재고 코드로 재현 |
| 쇼케이스 | `friskill:motion-showcase` | friskill | Animos 참고 카드·포트폴리오 장면 |
| 효과 통합 | `friskill:originkit-components` | friskill | Originkit의 실제 컴포넌트를 프로젝트에 적용 |

작업에 해당하는 스킬만 읽는다. 모든 모션 지침을 동시에 적용하지 않는다. 모달처럼 수명주기가 중요한 문제는 `dialog-motion`을 먼저 보고, 일반 타이밍·연출은 관련 제작·검수 스킬을 고른다.

정지 스크린샷만으로 원본의 시간·속도·이징을 측정했다고 말하지 않는다. 측정이 필요하면 녹화 파일과 Motiscope를 쓴다.
