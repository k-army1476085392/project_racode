# 프로젝트 노트

진행 중인 프로젝트를 관리하고, 배운 것과 참고 자료를 기록하는 엔지니어링 노트 앱입니다.
Next.js + shadcn/ui 로 만들었고, 데이터는 Supabase(클라우드)에 저장합니다.

- **프로젝트** — 상태, 우선순위, 태그, 진행률, 메모
- **노트** — 배운 것 / 작업 기록 / 문제 해결을 날짜와 함께 기록. 프로젝트에 묶거나 따로 둘 수 있음
- **참고 자료** — 다시 찾아볼 문서·강의·도구의 주소(URL)와 메모

## 다른 기기에서 실행하기

[Node.js](https://nodejs.org) 20.9 이상과 Git 이 필요합니다.

```bash
git clone <이 저장소 주소>
cd <받은 폴더>
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

이 상태로도 동작하지만, 데이터가 **그 기기의 브라우저에만** 저장됩니다.
여러 기기에서 같은 데이터를 보려면 아래 클라우드 설정을 해야 합니다.

## 클라우드 저장 설정 (Supabase)

처음 한 번만:

1. [supabase.com](https://supabase.com) 에서 프로젝트를 만듭니다.
2. SQL Editor 에 [`supabase/schema.sql`](supabase/schema.sql) 내용을 붙여 넣고 실행합니다.
   이 파일이 바뀌면(예: 노트·참고 자료 표 추가) 다시 실행하세요. 여러 번 실행해도 기존 데이터는 그대로입니다.

기기마다:

1. `.env.example` 을 `.env.local` 로 복사합니다.
2. Supabase 대시보드 > Project Settings > API 에 있는 주소와 키를 채웁니다.
3. `npm run dev` 를 다시 실행하면 로그인 화면이 나옵니다. 같은 계정으로 로그인하면 어느 기기에서든 같은 데이터가 보입니다.

`.env.local` 은 Git 에 올라가지 않으므로 기기마다 직접 만들어야 합니다.

## 명령어

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 배포용 빌드 |
| `npm run start` | 빌드한 앱 실행 |
| `npm run typecheck` | 타입 검사 |
| `npm run lint` | 린트 |

## 구조

- `components/workspace.tsx` — 전체 화면 (탭, 데이터 불러오기·저장)
- `components/projects-tab.tsx`, `notes-tab.tsx`, `links-tab.tsx` — 탭별 화면
- `components/*-form-dialog.tsx` — 추가·수정 창
- `components/auth-form.tsx` — 로그인·회원가입
- `lib/store.ts` — 저장 방식 (브라우저 / Supabase)
- `lib/seed.ts` — 처음 열 때 넣어 두는 프로젝트와 참고 자료
- `supabase/schema.sql` — 데이터베이스 테이블과 접근 규칙
