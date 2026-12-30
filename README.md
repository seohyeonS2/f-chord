# F코드

AI가 추천한 입문용 통기타를 사기 전에, 폰 화면에 실제 크기로 뜬 지판에서 F코드를 손으로 잡아 보는 웹앱입니다. GenRank.com 개발 공모전 2027 출품작입니다.

**써 보기: https://f-chord.vercel.app** (폰으로 여세요)

![배포된 앱의 휴대폰 화면: 기타 고르기, 카드로 크기 맞추기, 쉬운 F 잡기, 더 가까운 기타 안내](docs/images/screens.png)

기타를 고르고, 카드를 화면에 대서 크기를 맞추고, 쉬운 F와 진짜 F를 3초씩 잡습니다. "안 닿아요"를 누르면 칸이 더 짧은 기타를 보여 줍니다.

## GenRank API를 쓰는 곳

`GET /api/v2/questions/{slug}/results` 하나를 씁니다. `{slug}`는 [입문용 통기타 질문](https://www.genrank.com/ko-kr/q/music-best-general-4)의 `music-best-general-4`입니다.

| 하는 일                                     | 파일                                                                             |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| API를 부르고 기타별 언급 수를 셈            | [`packages/core/src/genrank.ts`](packages/core/src/genrank.ts)의 `fetchMentions` |
| 서버에서 부르고, 저장해 두고, 실패를 처리함 | [`apps/web/server/guitars.ts`](apps/web/server/guitars.ts)                       |
| 언급 수에 기타 치수를 붙임                  | [`packages/core/src/guitars.ts`](packages/core/src/guitars.ts)                   |

받은 값은 6시간 동안 다시 쓰고, 새로 받다가 실패하면 마지막 값을 측정한 주와 함께 보여 줍니다. 키는 서버에서만 읽습니다.

## 실행

Node 24와 pnpm이 필요합니다.

```sh
pnpm install
cp apps/web/.env.example apps/web/.env.local
pnpm dev
```

- `apps/web/.env.local`의 `GENRANK_API_KEY`에 [GenRank 키](https://www.genrank.com/api-key)를 넣습니다. 키가 없어도 앱은 돌아가고, 언급 수만 빠집니다. 배포한 곳에도 같은 이름의 환경 변수로 넣습니다.
- 키 없이 언급 수 화면을 보려면 `GENRANK_FAKE=1`을 넣습니다. `pnpm dev`에서만 켜지는 가짜 숫자입니다.
- `pnpm check`: 형식, 타입, 테스트, 빌드를 한 번에 확인합니다.
- `pnpm test:e2e`: 휴대폰 크기 브라우저로 처음부터 끝까지 눌러 봅니다. 1분쯤 걸리고, 처음 한 번은 시험용 크롬을 내려받습니다.
- `pnpm match-report`: 실제 응답의 기타가 치수 표와 어떻게 연결됐는지 보여 줍니다(API 1번 호출).

## 구조

서버를 따로 두지 않은 Next.js 앱 하나와, 화면을 모르는 TypeScript 패키지 하나입니다. Spring으로 치면 이렇습니다.

| 역할                                      | 파일                                                                 |
| ----------------------------------------- | -------------------------------------------------------------------- |
| 컨트롤러                                  | `apps/web/app/page.tsx`, `apps/web/app/guitars/[slug]/page.tsx`      |
| 서비스(저장해 두고 재사용, 실패 처리)     | `apps/web/server/guitars.ts`                                         |
| **외부 API 클라이언트**                   | `packages/core/src/genrank.ts`                                       |
| 도메인: 치수 표, 연결, 지판과 누르기 계산 | `packages/core/src/catalog.ts`, `guitars.ts`, `frets.ts`, `chord.ts` |
| 뷰(브라우저에서 도는 부분)                | `apps/web/components/`                                               |

## 데이터 출처

- **언급 수:** 출처: GenRank.com, [입문용 통기타 질문](https://www.genrank.com/ko-kr/q/music-best-general-4). 최근 4주 동안 AI 답변에 기타가 나온 수를 모델별로 받아 더한 값입니다. GenRank가 매긴 순위가 아닙니다. 같은 기타가 여러 이름으로 나뉘어 있으면 가장 큰 수 하나만 씁니다. 더하면 두 이름이 함께 나온 답변을 두 번 세기 때문입니다.
- **기타 치수:** 기타마다 출처 링크와 메모를 `packages/core/src/catalog.ts`에 적었습니다. 출처를 못 찾은 치수는 비워 두고 화면에 "치수 확인 중"으로 표시합니다. n번 프렛까지의 거리는 `줄 길이 × (1 − 2^(−n/12))`로 계산합니다.

## 한계

- 유리 화면이라 줄이 손끝을 누르는 아픔은 알 수 없습니다. 손이 닿는지만 봅니다.
- 폰이 눕힌 손가락을 한 점으로 읽을 수 있어, 검지가 여섯 줄을 다 눌렀는지는 가려내지 못합니다.
- 언급된 기타를 모두 보여 주지는 않습니다. 언급이 많은 10대와, 그 밖에 치수를 아는 기타만 나옵니다.
- 치수는 제조사와 판매처 페이지에서 옮겼고 실물을 재지는 않았습니다.

## 쓴 도구와 AI가 한 일

- **AI(Claude Code):** 화면 시안, 코드, 테스트, 문서, 기타 치수 조사. 아이디어도 AI와 여러 안을 주고받으며 골랐습니다.
- **사람:** 주제와 방향 선택, 디자인 방향 결정과 여러 차례의 수정 지시, 실제 폰 사용 확인, 제출 결정.
- **도구:** Next.js, React, TypeScript, Vitest, Playwright, Prettier. 글꼴은 Do Hyeon과 Gothic A1(Google Fonts, SIL OFL 1.1). 소리는 코드로 만들었고 남의 음악이나 그림은 쓰지 않았습니다.
