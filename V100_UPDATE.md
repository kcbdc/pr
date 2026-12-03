# V100 exact tree patch

## 목적
첨부한 3가지 나무 스타일과 동일한 계열의 나무를 섬 전체에 배치하도록 수정합니다.

## 적용 내용
- 섬의 3D 나무 생성 로직을 procedural tree에서 프로젝트 내장 GLB 자산으로 교체
- 사용 자산: round_tree_green, pine_tree, round_tree_autumn
- 모든 생성 나무는 위 3종 중 하나만 사용
- 나무 밑에 원형 잔디 패드, 돌, 풀, 작은 흰 꽃을 추가하여 예시 스타일과 유사하게 통일
- 나무 분포에서도 3종이 모두 나오도록 배치 로직 조정

## 변경 파일
- index.html

## 적용 방법
기존 프로젝트의 index.html을 본 파일로 교체한 뒤 강력 새로고침(Ctrl+Shift+R) 하세요.
