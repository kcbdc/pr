# V151 — 통합 검증 준비 및 이동 안정화
- V150 누적 적용 상태에 덮어쓰기. 캐시 151.
- 안전 좌표 탐색 실패 시 임의의 미검증 위치로 이동하지 않도록 복구 및 경로 탐색 수정.
- 공식 npm tarball을 네트워크 없이 설치할 수 있는 도구 추가. 원본은 포함하지 않음. 신뢰 가능한 출처에서 받은 파일만 사용.
  인터넷 연결 PC: `npm pack three@0.128.0` → `python tools/install-three-v151.py three-0.128.0.tgz` (선택: --sha256 공식적으로 확인한 해시).
- `python tools/test-v151-site.py --require-webgl`: 실제 HTML과 정적 자산을 가상 HTTP 출처에 연결해 초기화 및 항로 진단. 외부 API 호출 차단. 실제 항해 애니메이션 테스트는 아님.
- `node tools/test-v151-all.cjs`: 누적 회귀 및 통합 검사. `--release`는 수동 검증이 남아 있으므로 승인하지 않음.
- 확인: Node 항로 30개, 연구 101871개 및 CSV 일치, 모델 39개, Chromium 격리 메뉴 전환, 로더 장애, 복구 함수 검사 통과.
- 미확인: DNS 오류로 Three.js 미확보, Chromium 가상 HTTP 주소 접근 ERR_BLOCKED_BY_ADMINISTRATOR. 실제 WebGL, 실내, NPC, 조경, 실기기, 장시간 GPU 및 전체 디자인/중복 제거 미완료.
- 배포 전 수동 검사: 30개 방향별 실제 출항~접안(건너뛰기 포함), 메인 섬 인도·나무·벤치, NPC 정체 및 충돌, 전시관 4곳 입퇴장, 모바일 멀티터치, 30분 이상 GPU 객체 추이, 연구실 5개 메뉴와 저장/복원. 오류 발생 시 브라우저 콘솔과 화면 및 `stage4Diagnostics()` / `v139LayoutDiagnostics()` 결과 기록.
