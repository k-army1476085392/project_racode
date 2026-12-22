# 프로젝트 현황 대시보드

프로젝트별 상태, 우선순위, 태그, 진행률, 메모를 한 화면에서 관리하는 앱입니다.
Next.js + shadcn/ui 로 만들었고, 데이터는 Supabase(클라우드)에 저장합니다.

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

- `components/project-dashboard.tsx` — 대시보드 화면
- `components/project-form-dialog.tsx` — 프로젝트 추가·수정 창
- `components/auth-form.tsx` — 로그인·회원가입
- `lib/store.ts` — 저장 방식 (브라우저 / Supabase)
- `supabase/schema.sql` — 데이터베이스 테이블과 접근 규칙
