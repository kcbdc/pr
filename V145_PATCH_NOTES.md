# V145
V144 위에 적용. index.html, ui-07.js 캐시 버전 145. 기존 저장 키 유지.
- Worker 단계별 진행 상태, 30초 제한, 종료/취소/메시지 오류 공통 정리.
- 실험 조건 JSON 백업·병합 복원: 64KB, 20건, 형식 검증, 동일 조건 중복 제거, 한도 초과 시 기존 기록 유지.
- 조건 검증 함수 공유. 연구 모듈 전체 통합은 하지 않음.
- 회귀 테스트: node tools/test-v145-all.cjs (기존 V140~143 테스트 필요, Python Playwright 및 /usr/bin/chromium 필요). Chromium은 Blob Worker와 모의 저장소 사용.
- Three.js 원본 다운로드 DNS 실패. 실제 WebGL, 모바일 3D, GPU, 장시간 실행, 30초 시간 초과 실제 UI 동작은 미검증. 기존 V137 설치 도구 유지.
- 전체 디자인 및 보고서 재설계, 3D 리소스 정리 및 조작 변경은 미반영.
