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

## 2. 왜 이런 문제가 생겼나요? (Why did it happen?)

### 환경변수 크래시 (supabase.ts)
```typescript
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!  // ! 는 "무조건 있어"라고 약속하는 거예요
```
하지만 환경변수가 없으면 `undefined`가 되어서 앱이 터져요.

### useEffect 의존성 문제 (McKinseyAnalysis, SocraticSession)
```typescript
useEffect(() => {
    runAnalysis()  // 이 함수가 의존성 배열에 없어요!
}, [task.id])
```
React는 "runAnalysis가 바뀌면 어떡해?" 하고 혼란스러워해요.

### 타이머 매초 재실행 (TaskListNew)
```typescript
useEffect(() => {
    // 타이머 로직
}, [isTimerRunning, timeLeft])  // timeLeft가 매초 바뀌니까 effect가 매초 재실행!
```

### 메모리 누수 (에이전트들)
싱글톤 패턴의 Map에 데이터가 계속 쌓이는데, 정리하는 코드가 없었어요.
```typescript
private analyses: Map<string, McKinseyAnalysisState> = new Map()  // 영원히 커짐!
```

## 3. 어떻게 해결했나요? (How did we fix it?)

### 1) 환경변수 안전하게 처리
```typescript
// 수정 전
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!

// 수정 후
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
if (!supabaseUrl || !supabaseAnonKey) {
  console.warn('Supabase 환경변수가 설정되지 않았습니다.')
  return null
}
```

### 2) useEffect 의존성 + cleanup 추가
```typescript
// 수정 전
useEffect(() => {
    runAnalysis()
}, [task.id])

// 수정 후
const isMountedRef = useRef(true)

const runAnalysis = useCallback(async () => {
    // ... 로직
    if (!isMountedRef.current) return  // 컴포넌트가 사라졌으면 멈춰!
}, [task, onComplete])

useEffect(() => {
    isMountedRef.current = true
    return () => { isMountedRef.current = false }  // cleanup!
}, [])

useEffect(() => {
    runAnalysis()
}, [runAnalysis])
```

### 3) 타이머 의존성 최적화
```typescript
// 수정 전
useEffect(() => {
    // ...
}, [isTimerRunning, timeLeft])  // timeLeft 때문에 매초 재실행

// 수정 후
useEffect(() => {
    if (isTimerRunning) {
        interval = setInterval(() => {
            setTimeLeft((prev) => {
                if (prev <= 1) {
                    setIsTimerRunning(false)
                    return 0
                }
                return prev - 1
            })
        }, 1000)
    }
    return () => { if (interval) clearInterval(interval) }
}, [isTimerRunning])  // timeLeft 제거!
```

### 4) 캐시 정리 로직 추가
```typescript
// 수정 후 - 캐시에 만료 시간과 최대 크기 제한 추가
interface CachedAnalysis {
  data: McKinseyAnalysisState
  createdAt: number
}

const CACHE_MAX_SIZE = 50
const CACHE_TTL_MS = 30 * 60 * 1000  // 30분

private cleanupCache(): void {
  const now = Date.now()
  for (const [key, value] of this.analyses) {
    if (now - value.createdAt > CACHE_TTL_MS) {
      this.analyses.delete(key)  // 오래된 건 삭제!
    }
  }
}
```

### 5) 0으로 나누기 방지
```typescript
// 수정 전
return Number((weightedSum / totalWeight).toFixed(1))

// 수정 후
if (totalWeight === 0) return 0  // 0으로 나누기 방지!
return Number((weightedSum / totalWeight).toFixed(1))
```

### 6) console.log 제거 및 타입 안전성 개선
```typescript
// 수정 전
console.log('New task (v2):', newTask)
const taskWithId: Task = { ...newTask } as Task  // 위험한 타입 단언

// 수정 후 - console.log 제거, 모든 필드 명시적 지정
const taskWithId: Task = {
    id: crypto.randomUUID(),
    title: title.trim(),
    description: description.trim() || undefined,
    // ... 모든 필드 명시적으로 작성
}
```

## 4. 배운 점 (What did we learn?)

1. **환경변수는 항상 없을 수 있다고 가정하자** - `!` 대신 null 체크 필수
2. **useEffect 의존성 배열은 ESLint 규칙을 따르자** - 함수는 useCallback으로 감싸기
3. **비동기 작업은 cleanup이 필수** - 컴포넌트가 사라져도 상태 업데이트하면 에러!
4. **싱글톤 캐시는 메모리 관리 필수** - TTL과 최대 크기 제한 추가
5. **타입 단언(`as`)보다 명시적 타입 지정이 안전** - 런타임 에러 방지
6. **프로덕션 코드에 console.log 남기지 말자** - 로깅 프레임워크 사용 권장
