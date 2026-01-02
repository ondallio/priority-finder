# Hyration Error: Text content did not match

## 1. 무슨 문제가 발생했나요? (What happened?)
웹페이지를 새로고침할 때마다 에러 메시지가 콘솔에 떴어요.

- **오류 메시지**: `Error: Text content does not match server-rendered HTML.`
- **현상**: 서버에서 만든 페이지의 날짜와, 브라우저에서 다시 계산한 날짜가 서로 달랐어요.

## 2. 왜 이런 문제가 생겼나요? (Why did it happen?)
Next.js는 서버에서 먼저 HTML(뼈대)을 만들어서 보내주는데, 이때 `new Date()`를 사용하면 서버의 시간으로 기록돼요.
그런데 브라우저가 이 HTML을 받아서 다시 화면을 그릴 때(Hydration), 또 `new Date()`를 실행하니 **서로 다른 시간(밀리초 단위 차이)** 이 생성된 거예요.
서로 다른 내용을 가지고 있으니 React가 "어? 내가 받은 거랑 다르네?" 하고 에러를 낸 것이죠.

## 3. 어떻게 해결했나요? (How did we fix it?)
날짜가 변하지 않도록, 처음에는 **고정된 가짜 날짜(Fixed Date)** 를 사용하도록 바꿨어요.

**[수정 전]** 매번 새로운 시간을 만들어서 문제 발생
```typescript
created_at: new Date().toISOString(), // 실행할 때마다 시간이 바뀜!
updated_at: new Date().toISOString()
```

**[수정 후]** 고정된 시간을 사용해서 서버와 브라우저를 일치시킴
```typescript
const FIXED_DATE = '2025-01-04T00:00:00.000Z' // 언제나 똑같은 시간

const initialTasks: Task[] = [
    {
        // ...
        created_at: FIXED_DATE, // 서버든 브라우저든 항상 같음!
        updated_at: FIXED_DATE
    }
]
```

## 4. 배운 점 (What did we learn?)
서버와 브라우저가 동시에 실행하는 코드(초기값 설정 등)에는 `new Date()`나 `Math.random()`처럼 **항상 변하는 값**을 바로 넣으면 안 돼요.
대신 고정된 값을 쓰거나, `useEffect`를 사용해서 브라우저에서만 실행되도록 해야 안전해요.
