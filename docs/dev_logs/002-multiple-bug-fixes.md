# [2026-01-02] 코드베이스 전체 분석 및 버그 수정

## 1. 무슨 문제가 발생했나요? (What happened?)
코드베이스 전체 분석을 통해 10가지 잠재적 버그와 문제점을 발견했어요.

### 발견된 문제들:

| 심각도 | 문제 | 파일 |
|--------|------|------|
| HIGH | 환경변수 없으면 앱 크래시 | `supabase.ts` |
| HIGH | useEffect 의존성 배열 누락 | `McKinseyAnalysis.tsx` |
| HIGH | useEffect 의존성 배열 누락 | `SocraticSession.tsx` |
| HIGH | 비동기 cleanup 누락 | `AnalysisDialogue.tsx` |
| MEDIUM | 타이머 useEffect 매초 재실행 | `TaskListNew.tsx` |
| MEDIUM | 싱글톤 캐시 메모리 누수 | 에이전트 파일들 |
| MEDIUM | console.log 프로덕션 코드에 남음 | `TaskFormNew.tsx` |
| MEDIUM | 0으로 나누기 가능성 | `createPriorityMatrix.ts` |
| LOW | 미사용 파라미터 | `analyzeContext.ts` |
| LOW | 변수명과 클래스명 불일치 | `utils.ts` |

---

## 2. 왜 이런 문제가 생겼나요? (Why did it happen?)

### 환경변수 크래시 (supabase.ts)

> **쉬운 설명**: 환경변수는 앱이 실행될 때 외부에서 받아오는 비밀 정보예요.
> 마치 자물쇠를 열 때 필요한 비밀번호 같은 거죠!

```typescript
// ! (느낌표)는 "이 값은 무조건 있어!"라고 TypeScript에게 약속하는 거예요
// 하지만 실제로 없으면? 앱이 터져버려요! (크래시)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
```

**비유**: 친구에게 "내일 점심값 무조건 줄게!"라고 약속했는데, 정작 돈이 없으면 약속을 못 지키는 것과 같아요.

---

### useEffect 의존성 문제 (McKinseyAnalysis, SocraticSession)

> **쉬운 설명**: useEffect는 "어떤 값이 바뀌면 이 코드를 실행해줘"라고 React에게 부탁하는 거예요.
> 의존성 배열은 "이 값들을 감시해줘"라는 목록이에요.

```typescript
useEffect(() => {
    runAnalysis()  // 이 함수를 실행해!
}, [task.id])      // task.id가 바뀔 때만 실행해줘
// 문제: runAnalysis 함수가 목록에 없어요!
```

**비유**: 선생님(React)에게 "철수랑 영희가 떠들면 알려주세요"라고 했는데, 정작 민수가 떠드는 건 감시 안 하는 거예요. 민수(runAnalysis)도 감시 목록에 넣어야 해요!

---

### 타이머 매초 재실행 (TaskListNew)

> **쉬운 설명**: 타이머는 1초마다 숫자를 줄여야 하는데, 
> 의존성 배열에 `timeLeft`(남은 시간)가 있으면 1초마다 useEffect 전체가 다시 시작돼요!

```typescript
useEffect(() => {
    // 타이머 만들고...
}, [isTimerRunning, timeLeft])  // timeLeft가 매초 바뀜 -> 매초 이 코드 전체가 다시 실행!
```

**비유**: 요리할 때 타이머가 1초 줄어들 때마다 요리를 처음부터 다시 시작하는 것과 같아요. 엄청 비효율적이죠!

---

### 메모리 누수 (에이전트들)

> **쉬운 설명**: 메모리는 컴퓨터의 작업 공간이에요. 
> 사용한 데이터를 정리하지 않으면 공간이 점점 부족해져요!

```typescript
// Map은 데이터를 저장하는 상자예요
private analyses: Map<string, McKinseyAnalysisState> = new Map()
// 문제: 데이터를 계속 넣기만 하고 절대 안 비워요! 상자가 터질 때까지!
```

**비유**: 방에 물건을 계속 사들이는데 절대 버리지 않으면 어떻게 될까요? 결국 방이 물건으로 가득 차서 움직일 수도 없게 돼요!

---

### 비동기 cleanup 누락 (AnalysisDialogue)

> **쉬운 설명**: 비동기(async)는 "나중에 해줘"라는 뜻이에요.
> 예를 들어 서버에서 데이터를 받아오는 건 시간이 걸리죠.
> 근데 데이터가 오기 전에 사용자가 페이지를 떠나버리면?

```typescript
// 데이터 받아오는 중...
const result = await fetchData()  // 3초 걸림

// 3초 후에 데이터가 왔는데, 사용자는 이미 다른 페이지로 가버림!
setData(result)  // 에러! 이미 사라진 화면에 데이터를 넣으려고 해요!
```

**비유**: 피자 배달을 시켰는데, 피자가 오기 전에 이사를 가버린 거예요. 배달부가 "아무도 없는데 피자를 어디다 놔?"라고 당황하는 상황이에요!

---

## 3. 어떻게 해결했나요? (How did we fix it?)

### 1) 환경변수 안전하게 처리

```typescript
// ============================================
// 수정 전: 무조건 있다고 믿음 (위험!)
// ============================================
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!

// ============================================
// 수정 후: 없을 수도 있다고 가정 (안전!)
// ============================================

// 환경변수를 가져와요 (없으면 undefined)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

// 둘 중 하나라도 없으면?
if (!supabaseUrl || !supabaseAnonKey) {
  // 경고 메시지만 보여주고 앱은 계속 동작해요
  console.warn('Supabase 환경변수가 설정되지 않았습니다.')
  return null  // null을 반환해서 "DB 연결 없음" 상태로 동작
}

// 둘 다 있으면 정상적으로 연결!
export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

**핵심**: "없으면 어떡하지?"를 항상 먼저 생각해요!

---

### 2) useEffect 의존성 + cleanup 추가

```typescript
// ============================================
// 수정 전: 의존성 누락 + cleanup 없음
// ============================================
useEffect(() => {
    runAnalysis()
}, [task.id])

// ============================================
// 수정 후: 올바른 의존성 + cleanup 추가
// ============================================

// useRef: 컴포넌트가 살아있는지 체크하는 깃발이에요
// true = 살아있음, false = 사라짐
const isMountedRef = useRef(true)

// useCallback: 함수를 기억해두는 거예요
// task나 onComplete가 바뀔 때만 새 함수를 만들어요
const runAnalysis = useCallback(async () => {
    // 분석 작업 실행...
    
    // 중간중간 "아직 화면이 있나?" 확인해요
    if (!isMountedRef.current) return  // 화면이 사라졌으면 멈춰!
    
    // 화면이 아직 있으면 결과를 보여줘요
    setAnalysis(result)
}, [task, onComplete])  // 이 값들이 바뀌면 함수를 새로 만들어요

// 컴포넌트가 처음 나타날 때 & 사라질 때 실행
useEffect(() => {
    isMountedRef.current = true   // 깃발 올림: "나 살아있어!"
    
    return () => {
        isMountedRef.current = false  // 깃발 내림: "나 이제 사라져..."
    }
}, [])

// runAnalysis가 바뀔 때 실행
useEffect(() => {
    runAnalysis()
}, [runAnalysis])  // 이제 의존성이 올바르게 설정됐어요!
```

**핵심**: 
- 사용하는 모든 값을 의존성 배열에 넣기
- 화면이 사라지면 작업을 멈추기

---

### 3) 타이머 의존성 최적화

```typescript
// ============================================
// 수정 전: 매초 useEffect가 다시 실행됨 (비효율!)
// ============================================
useEffect(() => {
    // 타이머 설정...
}, [isTimerRunning, timeLeft])  // timeLeft가 매초 바뀜!

// ============================================
// 수정 후: 타이머 시작/정지할 때만 실행 (효율!)
// ============================================
useEffect(() => {
    let interval: NodeJS.Timeout | null = null  // 타이머 저장할 변수

    // 타이머가 실행 중일 때만 setInterval 시작
    if (isTimerRunning) {
        interval = setInterval(() => {
            // setTimeLeft에 함수를 전달하면 이전 값(prev)을 받을 수 있어요
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    // 시간 다 됐으면 타이머 멈추기
                    setIsTimerRunning(false)
                    return 0
                }
                return prev - 1  // 1초 빼기
            })
        }, 1000)  // 1000ms = 1초마다 실행
    }

    // cleanup 함수: 컴포넌트가 사라지거나 isTimerRunning이 바뀌면 실행
    return () => {
        if (interval) clearInterval(interval)  // 타이머 정리!
    }
}, [isTimerRunning])  // timeLeft 제거! 이제 시작/정지할 때만 실행돼요
```

**핵심**: `setTimeLeft((prev) => prev - 1)` 이렇게 하면 timeLeft를 의존성에 안 넣어도 돼요!

---

### 4) 캐시 정리 로직 추가

```typescript
// ============================================
// 캐시란? 자주 쓰는 데이터를 임시로 저장해두는 거예요
// 매번 새로 계산하면 느리니까, 한 번 계산한 건 저장해뒀다 다시 쓰는 거죠
// ============================================

// 캐시 데이터의 형태를 정의해요
interface CachedAnalysis {
  data: McKinseyAnalysisState  // 실제 분석 데이터
  createdAt: number            // 언제 만들었는지 (시간 기록)
}

// 캐시 설정값들
const CACHE_MAX_SIZE = 50              // 최대 50개까지만 저장
const CACHE_TTL_MS = 30 * 60 * 1000    // 30분(1800000ms) 지나면 삭제
// TTL = Time To Live = "얼마나 오래 살아있을 수 있는지"

// 캐시 정리하는 함수
private cleanupCache(): void {
    const now = Date.now()  // 현재 시간
    
    // 모든 캐시 항목을 하나씩 확인해요
    for (const [key, value] of this.analyses) {
        // 만든 지 30분이 넘었나?
        if (now - value.createdAt > CACHE_TTL_MS) {
            this.analyses.delete(key)  // 30분 지났으면 삭제!
        }
    }
    
    // 그래도 50개가 넘으면?
    if (this.analyses.size > CACHE_MAX_SIZE) {
        // 오래된 것부터 삭제해서 50개로 맞춰요
        // (실제 코드는 더 복잡하지만 개념은 이거예요)
    }
}
```

**비유**: 냉장고(캐시)에 음식(데이터)을 보관하는데:
- 유통기한(30분)이 지난 음식은 버려요
- 냉장고가 꽉 차면(50개 초과) 오래된 것부터 버려요

---

### 5) 0으로 나누기 방지

```typescript
// ============================================
// 수학에서 0으로 나누기는 불가능해요!
// 컴퓨터도 마찬가지로 에러가 나거나 이상한 값(NaN, Infinity)이 나와요
// ============================================

// 수정 전: 0으로 나눌 수 있음!
return Number((weightedSum / totalWeight).toFixed(1))
// totalWeight가 0이면? -> NaN (Not a Number, 숫자가 아님)

// 수정 후: 0인지 먼저 확인!
if (totalWeight === 0) {
    return 0  // 0으로 나눌 상황이면 그냥 0을 반환해요
}
return Number((weightedSum / totalWeight).toFixed(1))  // 안전하게 나누기!
```

**비유**: 피자를 나눠 먹을 때 "0명이서 나눠 먹자"라고 하면 말이 안 되죠? 사람이 없으면 나눌 수 없어요!

---

### 6) console.log 제거 및 타입 안전성 개선

```typescript
// ============================================
// console.log는 개발할 때 값을 확인하려고 쓰는 거예요
// 하지만 실제 서비스(프로덕션)에서는 지워야 해요!
// 이유: 성능 저하 + 보안 문제 (민감한 정보가 노출될 수 있음)
// ============================================

// 수정 전
console.log('New task (v2):', newTask)  // 개발용 로그 (지워야 함!)

// as Task는 "이거 Task 타입이야!"라고 강제로 우기는 거예요
// 실제로 다른 타입이어도 TypeScript가 믿어버려요 (위험!)
const taskWithId: Task = { ...newTask } as Task

// ============================================
// 수정 후: 모든 필드를 명확하게 적어요
// ============================================

// 이렇게 하면 TypeScript가 "어? title 빠졌는데?" 하고 알려줘요
const taskWithId: Task = {
    id: crypto.randomUUID(),           // 고유 ID 생성
    title: title.trim(),               // 제목 (앞뒤 공백 제거)
    description: description.trim() || undefined,  // 설명
    category,                          // 카테고리
    deadline: deadline || undefined,   // 마감일
    priority_score: 0,                 // 우선순위 점수
    importance_score: 5,               // 중요도
    urgency_score: 5,                  // 긴급도
    status: 'active',                  // 상태
    is_one_thing: false,               // One Thing 여부
    created_at: new Date().toISOString(),   // 생성 시간
    updated_at: new Date().toISOString()    // 수정 시간
}
// 이제 필드 하나라도 빠지면 빨간 줄이 그어져요!
```

**핵심**: 
- `console.log`는 개발 끝나면 지우기!
- `as` 대신 모든 필드를 직접 적어서 실수 방지하기

---

## 4. 배운 점 (What did we learn?)

### 1. 환경변수는 항상 없을 수 있다고 가정하자
```
나쁜 예: process.env.API_KEY!  (무조건 있다고 믿음)
좋은 예: if (!process.env.API_KEY) { 에러처리 }
```

### 2. useEffect 의존성 배열은 ESLint 규칙을 따르자
```
useEffect 안에서 쓰는 모든 변수/함수를 배열에 넣어요!
함수는 useCallback으로 감싸면 불필요한 재실행을 막을 수 있어요.
```

### 3. 비동기 작업은 cleanup이 필수
```
페이지를 떠나도 데이터를 받아오는 작업은 계속 진행돼요.
받아온 후에 "화면이 아직 있나?" 확인하는 게 중요해요!
```

### 4. 싱글톤 캐시는 메모리 관리 필수
```
데이터를 저장만 하고 안 지우면 메모리가 계속 커져요.
TTL(유통기한)과 최대 크기 제한을 꼭 넣어요!
```

### 5. 타입 단언(`as`)보다 명시적 타입 지정이 안전
```
as Type: "내가 맞다고 했으니 믿어!" (위험)
직접 작성: "이 필드들이 필요해" (안전, 빠뜨리면 에러)
```

### 6. 프로덕션 코드에 console.log 남기지 말자
```
개발할 때: console.log로 값 확인 OK
배포할 때: 다 지우거나 로깅 라이브러리 사용
```

---

## 용어 정리 (Glossary)

| 용어 | 쉬운 설명 |
|------|----------|
| **환경변수** | 앱 외부에서 주입하는 설정값 (비밀번호 같은 것) |
| **useEffect** | "이 값이 바뀌면 이 코드 실행해줘"라고 React에게 부탁하는 것 |
| **의존성 배열** | useEffect가 감시할 값들의 목록 |
| **cleanup** | 컴포넌트가 사라질 때 뒷정리하는 코드 |
| **캐시** | 자주 쓰는 데이터를 임시 저장해두는 것 |
| **TTL** | Time To Live, 데이터의 유통기한 |
| **비동기(async)** | "나중에 완료될 작업"을 기다리는 방식 |
| **메모리 누수** | 안 쓰는 데이터가 계속 쌓여서 메모리를 잡아먹는 것 |
| **싱글톤** | 앱 전체에서 딱 하나만 존재하는 객체 |
| **타입 단언** | TypeScript에게 "이 타입이야!"라고 강제로 알려주는 것 |
