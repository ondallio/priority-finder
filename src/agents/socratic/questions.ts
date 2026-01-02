// ============================================
// 소크라테스식 질문 템플릿
// ============================================

import { QuestionPhase, QuestionType } from '../types'

export interface QuestionTemplate {
  id: string
  phase: QuestionPhase
  type: QuestionType
  template: string
  depth: number
  followUpTriggers: string[] // 이 키워드가 답변에 있으면 더 깊은 질문
}

// 목적 탐색 질문
export const purposeQuestions: QuestionTemplate[] = [
  {
    id: 'purpose_1',
    phase: 'purpose',
    type: 'why',
    template: '"{task}"을(를) 해야 하는 진짜 이유는 무엇인가요?',
    depth: 1,
    followUpTriggers: ['해야 해서', '시켜서', '의무']
  },
  {
    id: 'purpose_2',
    phase: 'purpose',
    type: 'why',
    template: '이 일을 완료했을 때, 당신이 기대하는 가장 큰 변화는 무엇인가요?',
    depth: 2,
    followUpTriggers: ['모르겠', '글쎄', '그냥']
  },
  {
    id: 'purpose_3',
    phase: 'purpose',
    type: 'how',
    template: '이 일이 당신의 인생에서 어떤 의미를 가지나요?',
    depth: 3,
    followUpTriggers: ['의미 없', '별로']
  },
  {
    id: 'purpose_4',
    phase: 'purpose',
    type: 'why',
    template: '누군가 "왜 이걸 해?"라고 물으면, 어떻게 대답하시겠어요?',
    depth: 2,
    followUpTriggers: ['잘 모르', '설명하기 어려']
  },
  {
    id: 'purpose_5',
    phase: 'purpose',
    type: 'compare',
    template: '이 일을 하는 것과 하지 않는 것, 1년 후 당신의 모습은 어떻게 다를까요?',
    depth: 3,
    followUpTriggers: ['같을', '변화 없']
  }
]

// 결과 예측 질문
export const consequenceQuestions: QuestionTemplate[] = [
  {
    id: 'consequence_1',
    phase: 'consequence',
    type: 'what_if',
    template: '만약 이 일을 하지 않는다면, 어떤 결과가 예상되나요?',
    depth: 1,
    followUpTriggers: ['괜찮', '문제없', '상관없']
  },
  {
    id: 'consequence_2',
    phase: 'consequence',
    type: 'what_if',
    template: '이 일을 미룬다면, 누가 가장 영향을 받을까요?',
    depth: 2,
    followUpTriggers: ['나만', '아무도']
  },
  {
    id: 'consequence_3',
    phase: 'consequence',
    type: 'what_if',
    template: '최악의 경우, 이 일을 못하면 어떤 일이 벌어질까요?',
    depth: 3,
    followUpTriggers: ['별일', '큰일']
  },
  {
    id: 'consequence_4',
    phase: 'consequence',
    type: 'how',
    template: '이 일의 마감이 지났을 때 느낄 감정은 무엇일까요?',
    depth: 2,
    followUpTriggers: ['상관없', '괜찮']
  },
  {
    id: 'consequence_5',
    phase: 'consequence',
    type: 'compare',
    template: '이 일을 성공적으로 마쳤을 때와 실패했을 때, 가장 큰 차이는 무엇일까요?',
    depth: 3,
    followUpTriggers: ['차이 없', '똑같']
  }
]

// 가치 확인 질문
export const valueQuestions: QuestionTemplate[] = [
  {
    id: 'value_1',
    phase: 'value',
    type: 'why',
    template: '이 일을 통해 당신이 얻고 싶은 것은 무엇인가요?',
    depth: 1,
    followUpTriggers: ['모르겠', '그냥', '없']
  },
  {
    id: 'value_2',
    phase: 'value',
    type: 'how',
    template: '이 일이 당신의 핵심 가치(예: 성장, 안정, 인정 등)와 어떻게 연결되나요?',
    depth: 2,
    followUpTriggers: ['연결 안', '상관없']
  },
  {
    id: 'value_3',
    phase: 'value',
    type: 'compare',
    template: '10년 후의 당신이 이 결정을 본다면, 어떤 조언을 해줄까요?',
    depth: 3,
    followUpTriggers: ['모르겠', '글쎄']
  },
  {
    id: 'value_4',
    phase: 'value',
    type: 'why',
    template: '이 일을 하면서 가장 두려운 것은 무엇인가요?',
    depth: 2,
    followUpTriggers: ['없', '두렵지 않']
  },
  {
    id: 'value_5',
    phase: 'value',
    type: 'how',
    template: '이 일이 당신을 어떤 사람으로 만들어줄까요?',
    depth: 3,
    followUpTriggers: ['변화 없', '그대로']
  }
]

// 우선순위 확정 질문
export const priorityQuestions: QuestionTemplate[] = [
  {
    id: 'priority_1',
    phase: 'priority',
    type: 'compare',
    template: '오늘 딱 하나만 할 수 있다면, 이 일을 선택하시겠어요? 왜 그런가요?',
    depth: 1,
    followUpTriggers: ['아니', '다른']
  },
  {
    id: 'priority_2',
    phase: 'priority',
    type: 'why',
    template: '다른 모든 할 일을 제쳐두고 이것만 한다면, 그 이유는 무엇인가요?',
    depth: 2,
    followUpTriggers: ['제쳐둘 수 없', '다른 것도']
  },
  {
    id: 'priority_3',
    phase: 'priority',
    type: 'what_if',
    template: '만약 이 일에 모든 에너지를 쏟는다면, 포기해야 할 것은 무엇인가요?',
    depth: 3,
    followUpTriggers: ['없', '포기 안']
  },
  {
    id: 'priority_4',
    phase: 'priority',
    type: 'how',
    template: '이 일의 진정한 긴급함은 어디서 오나요? 외부 압박인가요, 내부 동기인가요?',
    depth: 2,
    followUpTriggers: ['외부', '압박', '시켜서']
  },
  {
    id: 'priority_5',
    phase: 'priority',
    type: 'compare',
    template: '지금 이 일을 1순위로 둔다면, 당신의 삶에 어떤 메시지를 보내는 걸까요?',
    depth: 3,
    followUpTriggers: ['모르겠', '메시지가 없']
  }
]

// 모든 질문 합치기
export const allQuestions: QuestionTemplate[] = [
  ...purposeQuestions,
  ...consequenceQuestions,
  ...valueQuestions,
  ...priorityQuestions
]

// 단계별 질문 가져오기
export function getQuestionsByPhase(phase: QuestionPhase): QuestionTemplate[] {
  switch (phase) {
    case 'purpose':
      return purposeQuestions
    case 'consequence':
      return consequenceQuestions
    case 'value':
      return valueQuestions
    case 'priority':
      return priorityQuestions
    default:
      return []
  }
}

// 다음 단계 가져오기
export function getNextPhase(currentPhase: QuestionPhase): QuestionPhase | null {
  const phases: QuestionPhase[] = ['purpose', 'consequence', 'value', 'priority']
  const currentIndex = phases.indexOf(currentPhase)
  if (currentIndex < phases.length - 1) {
    return phases[currentIndex + 1]
  }
  return null
}

// 단계 이름 (한국어)
export const phaseNames: Record<QuestionPhase, string> = {
  purpose: '목적 탐색',
  consequence: '결과 예측',
  value: '가치 확인',
  priority: '우선순위 확정'
}

// 가치 키워드 목록 (답변 분석용)
export const valueKeywords = {
  growth: ['성장', '발전', '배움', '향상', '개선', '진보'],
  stability: ['안정', '안전', '보장', '확실', '편안'],
  recognition: ['인정', '칭찬', '존경', '명성', '평판'],
  freedom: ['자유', '자율', '독립', '선택', '통제'],
  connection: ['관계', '사람', '팀', '가족', '친구', '소통'],
  achievement: ['성취', '달성', '완수', '성공', '목표'],
  creativity: ['창의', '창작', '새로운', '혁신', '아이디어'],
  impact: ['영향', '기여', '도움', '변화', '의미']
}

// 감정 키워드 목록
export const emotionKeywords = {
  positive: ['기쁨', '행복', '만족', '뿌듯', '설렘', '희망', '자신감'],
  negative: ['두려움', '걱정', '불안', '스트레스', '부담', '압박', '후회'],
  neutral: ['그냥', '보통', '평범', '일반적']
}

