# 추가 출처와 스크린샷 대응

2026-11-05에 다운로드/스킬추가의 스크린샷 14장을 확인했다. 개인 계정 정보가 있는 원본 스크린샷은 Git에 올리지 않았다.

| 스크린샷 | 출처 | 반영 |
|---|---|---|
| IMG_7047 | https://github.com/emilkowalski/skills | 공개 스킬 17개. 모션 9개와 디자인 8개를 각각 분류 |
| IMG_7048 | https://motion.dev/plus | 공개 MIT Motion 공식 스킬만 포함; 유료 소스 제외 |
| IMG_7049 | https://github.com/KumarSashank/motiscope | 공식 portable 스킬 4개·표준 라이브러리 Python CLI·참고 문서 포함 |
| IMG_7068 | https://animos.app/ | 자체 제작 `motion-showcase` 활용 지침 |
| IMG_7069 | https://savee.com/ | 자체 제작 `design-references`에 출처와 조사 방법 |
| IMG_7070 | https://www.cosmos.so/ | 위와 같음 |
| IMG_7071 | https://www.designspiration.com/ | 위와 같음 |
| IMG_7072–7076, IMG_7078 | https://www.originkit.dev/ | 자체 제작 `originkit-components`, 외부 컴포넌트 코드 미포함 |
| IMG_7077 | 라벤더·샤르트뢰즈·토마토 레드 예시 | `design-references`에 참고 팔레트로 기록, 전역 토큰에 적용하지 않음 |

고정한 버전은 루트 `sources.lock.json`에 기록했다. Emil과 Motiscope의 MIT 라이선스는 각 배포 스킬에 포함한다. Motiscope의 ATTRIBUTION도 런타임에 유지한다. Motion은 공식 설치 문서와 npm 패키지에서 MIT를 명시하며, 상위 저장소에 별도 LICENSE 파일이 없어 `NOTICE.md`에 출처와 근거를 남겼다.

Motiscope portable 스킬의 실행 경로 안내만 이 번들에 맞게 보완했다. 외부 스킬의 지침은 유지하고 일부 파일의 줄 끝 공백만 정리했다. 기존 emoji-stripper의 description은 YAML에서 유효하도록 여러 줄 문자열로 변경했다. 업데이트 시 고정 커밋과 라이선스를 확인하고 스킬 본문·스크립트를 검토한 뒤 갱신한다. 외부 스킬의 지침은 사용자 요청과 실행 환경 권한을 확장하지 않는다.
