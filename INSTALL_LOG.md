# 우선순위 파인더 - 설치 로그

## 📅 설치 일자
2026년 1월 2일

---

## 📦 새로 추가된 파일 목록

### 에이전트 시스템 (`src/agents/`)

#### 공통 타입 정의
- `src/agents/types.ts` - 모든 에이전트의 공통 타입 정의

#### 소크라테스 에이전트 (`src/agents/socratic/`)
| 파일 | 설명 |
|------|------|
| `SocraticAgent.ts` | 소크라테스 에이전트 메인 클래스 |
| `questions.ts` | 질문 템플릿 및 유틸리티 |
| `index.ts` | Export 모듈 |
| `skills/generateQuestion.ts` | 질문 생성 스킬 |
| `skills/analyzeAnswer.ts` | 답변 분석 스킬 |
| `skills/extractInsights.ts` | 통찰 추출 스킬 |
| `skills/calculateValueScore.ts` | 가치 점수 계산 스킬 |

#### 맥킨지 에이전트 (`src/agents/mckinsey/`)
| 파일 | 설명 |
|------|------|
| `McKinseyAgent.ts` | 맥킨지 에이전트 메인 클래스 |
| `index.ts` | Export 모듈 |
| `skills/defineProblem.ts` | 문제 정의 스킬 (MECE) |
| `skills/analyzeContext.ts` | 상황 분석 스킬 (5W1H) |
| `skills/identifyStakeholders.ts` | 이해관계자 분석 스킬 |
| `skills/findRootCause.ts` | 근본 원인 분석 스킬 (5 Whys) |
| `skills/createPriorityMatrix.ts` | 우선순위 매트릭스 스킬 (아이젠하워) |
| `skills/calculatePriorityScore.ts` | 우선순위 점수 계산 스킬 |

#### One Thing 추천 에이전트 (`src/agents/priority/`)
| 파일 | 설명 |
|------|------|
| `PriorityAgent.ts` | One Thing 추천 에이전트 메인 클래스 |
| `index.ts` | Export 모듈 |
| `skills/aggregateAnalysis.ts` | 분석 통합 스킬 |
| `skills/rankTasks.ts` | 할 일 순위 매기기 스킬 |
| `skills/identifyOneThing.ts` | One Thing 특정 스킬 |
| `skills/generateRecommendation.ts` | 추천 이유 생성 스킬 |

#### 통합 Export
- `src/agents/index.ts` - 모든 에이전트 및 스킬 통합 export

### UI 컴포넌트 (`src/components/`)
| 파일 | 설명 |
|------|------|
| `SocraticSession.tsx` | 소크라테스식 질문 세션 UI |
| `McKinseyAnalysis.tsx` | 맥킨지 분석 결과 UI |
| `OneThingRecommendation.tsx` | One Thing 추천 결과 UI |

---

## 🏗️ 구조 요약

```
src/agents/
├── index.ts                          # 통합 export
├── types.ts                          # 공통 타입 정의
├── socratic/
│   ├── SocraticAgent.ts              # 소크라테스 에이전트
│   ├── questions.ts                  # 질문 템플릿
│   ├── index.ts
│   └── skills/
│       ├── generateQuestion.ts       # 질문 생성
│       ├── analyzeAnswer.ts          # 답변 분석
│       ├── extractInsights.ts        # 통찰 추출
│       └── calculateValueScore.ts    # 가치 점수
├── mckinsey/
│   ├── McKinseyAgent.ts              # 맥킨지 에이전트
│   ├── index.ts
│   └── skills/
│       ├── defineProblem.ts          # 문제 정의 (MECE)
│       ├── analyzeContext.ts         # 상황 분석 (5W1H)
│       ├── identifyStakeholders.ts   # 이해관계자 분석
│       ├── findRootCause.ts          # 근본 원인 (5 Whys)
│       ├── createPriorityMatrix.ts   # 우선순위 매트릭스
│       └── calculatePriorityScore.ts # 우선순위 점수
└── priority/
    ├── PriorityAgent.ts              # One Thing 에이전트
    ├── index.ts
    └── skills/
        ├── aggregateAnalysis.ts      # 분석 통합
        ├── rankTasks.ts              # 순위 매기기
        ├── identifyOneThing.ts       # One Thing 특정
        └── generateRecommendation.ts # 추천 생성

src/components/
├── SocraticSession.tsx               # 소크라테스 세션 UI
├── McKinseyAnalysis.tsx              # 맥킨지 분석 UI
└── OneThingRecommendation.tsx        # 추천 결과 UI
```

---

## 🤖 에이전트 & 스킬 요약

### 1. 소크라테스 에이전트 (Socratic Agent)
**목적**: 깊은 자기 이해를 통해 할 일의 본질적 가치 탐색

| 스킬 | 기능 |
|------|------|
| `generateQuestion` | 4단계 질문 생성 (목적→결과→가치→우선순위) |
| `analyzeAnswer` | 답변의 감정/키워드/가치 분석 |
| `extractInsights` | 핵심 동기, 두려움, 가치, 갈등 추출 |
| `calculateValueScore` | 내재적 가치, 정렬도, 감정적 무게 점수화 |

**질문 단계:**
1. Purpose (목적 탐색) - 왜 이 일을 해야 하는가?
2. Consequence (결과 예측) - 하지 않으면 어떻게 되는가?
3. Value (가치 확인) - 어떤 가치와 연결되는가?
4. Priority (우선순위) - 정말 이것이 가장 중요한가?

---

### 2. 맥킨지 에이전트 (McKinsey Agent)
**목적**: 구조화된 문제해결 프레임워크로 객관적 분석

| 스킬 | 기능 |
|------|------|
| `defineProblem` | MECE 원칙으로 문제 정의 |
| `analyzeContext` | 5W1H 상황 분석 |
| `identifyStakeholders` | 이해관계자 분석 |
| `findRootCause` | 5 Whys 근본 원인 분석 |
| `createPriorityMatrix` | 아이젠하워 매트릭스 생성 |
| `calculatePriorityScore` | 0-100 우선순위 점수 계산 |

**아이젠하워 매트릭스:**
```
        높은 긴급도    |    낮은 긴급도
높은    ┌─────────────┼─────────────┐
중요도  │  DO FIRST   │   SCHEDULE  │
        │  즉시 실행   │   계획 수립  │
        ├─────────────┼─────────────┤
낮은    │  DELEGATE   │  ELIMINATE  │
중요도  │   위임      │    제거     │
        └─────────────┴─────────────┘
```

---

### 3. One Thing 추천 에이전트 (Priority Agent)
**목적**: 두 분석을 통합하여 가장 중요한 일 추천

| 스킬 | 기능 |
|------|------|
| `aggregateAnalysis` | 소크라테스/맥킨지 결과 통합 |
| `rankTasks` | 모든 할 일 순위 매기기 |
| `identifyOneThing` | One Thing 특정 (사용자 선호도 반영) |
| `generateRecommendation` | 추천 이유 및 실행 단계 생성 |

**점수 가중치:**
- 소크라테스 분석: 50% (내면적 가치)
- 맥킨지 분석: 50% (객관적 우선순위)

---

## 📋 사용 방법

### 에이전트 Import
```typescript
// 전체 import
import { 
  socraticAgent, 
  mckinseyAgent, 
  priorityAgent 
} from '@/agents'

// 개별 스킬 import
import { generateQuestion, analyzeAnswer } from '@/agents/socratic'
import { defineProblem, createPriorityMatrix } from '@/agents/mckinsey'
import { identifyOneThing, generateRecommendation } from '@/agents/priority'
```

### 소크라테스 세션 시작
```typescript
// 세션 시작
socraticAgent.startSession(task)

// 질문 생성
const question = await socraticAgent.generateQuestion({
  task,
  previousAnswers: [],
  questionPhase: 'purpose'
})

// 답변 처리
const result = await socraticAgent.processAnswer(
  task,
  question.data.questionId,
  question.data.question,
  userAnswer
)
```

### 맥킨지 분석 실행
```typescript
// 전체 분석 실행
const result = await mckinseyAgent.runFullAnalysis(task)

// 개별 스킬 실행
const problem = await mckinseyAgent.defineProblem({ task })
const context = await mckinseyAgent.analyzeContext({ task, problemDefinition: problem.data })
```

### One Thing 추천
```typescript
// 전체 추천 프로세스
const result = await priorityAgent.findOneThing(
  tasks,
  analysisResults,
  userPreferences
)

// 빠른 추천 (기존 점수 기반)
const quickResult = await priorityAgent.quickFindOneThing(tasks)
```

### UI 컴포넌트 사용
```tsx
// 소크라테스 세션
<SocraticSession 
  task={selectedTask}
  onComplete={(result) => console.log(result)}
  onClose={() => setShowSession(false)}
/>

// 맥킨지 분석
<McKinseyAnalysis
  task={selectedTask}
  onComplete={(result) => console.log(result)}
  onClose={() => setShowAnalysis(false)}
/>

// One Thing 추천
<OneThingRecommendation
  oneThing={oneThing}
  recommendation={recommendation}
  rankedTasks={rankedTasks}
  onMarkAsOneThing={(task) => handleMarkAsOneThing(task)}
/>
```

---

## ⚠️ 주의사항

1. **Supabase 연동 필요**: 현재 에이전트는 로컬 상태만 관리합니다. Supabase에 데이터를 저장하려면 추가 구현이 필요합니다.

2. **세션 지속성**: 페이지 새로고침 시 세션 데이터가 초기화됩니다. 지속성이 필요하면 Supabase 또는 로컬 스토리지 연동이 필요합니다.

3. **타입 안전성**: 모든 스킬은 `SkillResult<T>` 타입을 반환합니다. `success` 필드를 항상 확인하세요.

---

## 🔜 다음 단계 (TODO)

- [ ] Supabase 데이터베이스 스키마 생성 (에이전트 세션 저장)
- [ ] 메인 페이지에 에이전트 UI 통합
- [ ] 실시간 One Thing 추천 위젯
- [ ] 분석 히스토리 저장 및 조회
- [ ] AI API 연동 (더 정교한 답변 분석)

---

## 📊 파일 통계

| 카테고리 | 파일 수 |
|----------|---------|
| 타입 정의 | 1 |
| 소크라테스 에이전트 | 7 |
| 맥킨지 에이전트 | 8 |
| Priority 에이전트 | 6 |
| UI 컴포넌트 | 3 |
| **총합** | **25** |

---

*이 문서는 에이전트 시스템 설치 후 자동 생성되었습니다.*

