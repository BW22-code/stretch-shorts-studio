# Stretch Shorts Studio

직접 촬영한 무음 스트레칭 영상을 **Claude Code + Remotion**으로 고퀄리티 9:16 유튜브 쇼츠(`1080×1920`, 30fps)로 자동 제작하는 스튜디오입니다.

기존 스트레칭 쇼츠의 촌스러운 네모칸 근육 이미지와 테두리 자막 대신, 아래 요소를 코드 기반으로 일관되게 합성합니다:
- **네모칸 없는 투명 SVG 근육 오버레이** — 전면·후면·측면 실루엣 위 12개 주요 근육 부위 발광(펄스) 강조 + 얇은 지시선 라벨
- **에디토리얼 한글 자막** — 로컬 번들 `Pretendard` 폰트, 1~2줄 호흡 단위 모션, `**키워드**` 컬러 강조, 유튜브 쇼츠 우측·하단 UI 안전영역 자동 준수
- **호흡·유지 원형 타이머 & O/X 자세 교정 배지 & 곡선 방향 화살표**
- **무료 한국어 AI 나레이션 자동 싱크** — `edge-tts`(API 키 불필요)로 구간별 음성 합성 + 프레임 단위 자동 싱크 *(직접 후녹음 파일 연결도 지원)*

---

## 빠른 시작 (내 PC에서 설치)

필수 프로그램: **Node.js 22+**, **Python 3.10+**, **FFmpeg**

```bash
# 1. 저장소 클론
git clone https://github.com/BW22-code/stretch-shorts-studio.git
cd stretch-shorts-studio

# 2. Node 패키지 설치
npm install

# 3. 무료 한국어 TTS 엔진 설치
pip install edge-tts

# 4. FFmpeg 설치 (미설치 시)
# macOS: brew install ffmpeg
# Ubuntu/Debian: sudo apt-get install -y ffmpeg
# Windows: winget install Gyan.FFmpeg
```

### 데모 쇼츠 바로 렌더링해 보기

```bash
npm run demo
```

실행이 끝나면 아래 파일이 생성됩니다:
- `output/sample-thoracic-open-book.mp4` — 완성된 9:16 쇼츠 영상 (흉추 회전 스트레칭)
- `output/sample-thoracic-open-book-qa/*.png` — 인트로·근육·호흡 타이머·자세 교정·아웃트로 QA 미리보기 이미지

---

## Antigravity에서 바로 사용하기 (Remote / 로컬)

1. Antigravity 프로젝트에 이 GitHub 저장소(`BW22-code/stretch-shorts-studio`)를 연결합니다.
   * **Remote 환경**에서는 `.agents/environment.json` 덕분에 `npm install`, `ffmpeg`, `edge-tts`가 자동으로 설치됩니다.
   * `AGENTS.md` 규칙과 `.agents/skills/make-short/SKILL.md` 스킬이 자동으로 로드됩니다.
2. 직접 촬영한 스트레칭 영상을 업로드(또는 `input/`에 추가)한 뒤, 아래처럼 요청하면 됩니다:

```text
input/my-stretch.mp4 영상으로 누워서 하는 발목 펌핑 스트레칭 쇼츠 만들어줘
```

---

## Claude Code로 새 쇼츠 만들기

1. 직접 촬영한 스트레칭 원본 영상을 `input/` 폴더에 넣습니다. (예: `input/my-stretch.mp4`)
2. 이 프로젝트 폴더에서 **Claude Code**를 열고 아래처럼 입력합니다:

```text
/make-short input/my-stretch.mp4 누워서 하는 발목 펌핑 스트레칭
```

Antigravity와 Claude Code 모두 자동으로:
1. 원본 영상 길이·해상도를 분석하고
2. 인기 쇼츠 구조(훅 → 근육 원리 → 자세 → 호흡/타이머 → 주의사항 → 세트 안내)에 맞춰 `episodes/<slug>/episode.json`을 작성한 뒤
3. 무료 한국어 AI 보이스(`voice.mp3`) + 타이밍(`timings.json`)을 생성하고
4. `output/<slug>-qa/*.png`로 시각 품질을 점검한 뒤 최종 `output/<slug>.mp4`를 렌더링합니다.

---

## 직접 녹음한 음성을 쓰고 싶다면?

`episodes/<slug>/episode.json`의 `audio` 설정을 아래처럼 바꾸고, 같은 폴더에 녹음 파일(`voice.mp3`)과 구간 시간표(`timings.json`)를 넣은 뒤 `npm run build-episode -- <slug>`를 실행하면 됩니다.

```json
"audio": {
  "mode": "file",
  "file": "voice.mp3"
}
```

## 주요 명령어

| 명령어 | 설명 |
| :--- | :--- |
| `npm run demo` | 샘플 데모 배경 + 흉추 회전 쇼츠 전체 렌더링 |
| `npm run inspect -- input/clip.mp4` | 원본 영상 해상도·FPS·길이 확인 |
| `npm run build-episode -- <slug>` | 특정 에피소드 QA 프레임 + 최종 MP4 렌더링 |
| `npm run build-episode -- <slug> -- --force-tts` | 대본 수정 후 TTS 재합성 + 렌더링 |
| `npm run studio` | Remotion Studio 브라우저 실시간 미리보기 실행 |
| `npm test && npm run typecheck` | 단위/통합 테스트 및 타입 체크 |
