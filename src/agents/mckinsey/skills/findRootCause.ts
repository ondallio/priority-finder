// ============================================
// 스킬: 근본 원인 분석 (5 Whys)
// ============================================

import { Task } from '@/lib/supabase'
import {
  FindRootCauseInput,
  FindRootCauseOutput,
  WhyChainItem,
  SkillResult
} from '../../types'

/**
 * 5 Whys 체인 생성
 */
function generate5WhysChain(task: Task, problemStatement: string): WhyChainItem[] {
  const chain: WhyChainItem[] = []
  
  // 카테고리별 Why 체인
  if (task.category === 'have_to_do') {
    chain.push({
      level: 1,
      question: `왜 "${task.title}"을(를) 해야 하나요?`,
      answer: '외부에서 요청했거나 의무적으로 수행해야 하는 작업이기 때문입니다.'
    })
    
    chain.push({
      level: 2,
      question: '왜 이것이 의무적인가요?',
      answer: '특정 역할, 책임, 또는 약속에 따른 기대가 있기 때문입니다.'
    })
    
    chain.push({
      level: 3,
      question: '왜 그 기대를 충족해야 하나요?',
      answer: '신뢰 유지, 관계 보존, 또는 결과에 대한 책임이 있기 때문입니다.'
    })
    
    chain.push({
      level: 4,
      question: '왜 그 신뢰와 관계가 중요한가요?',
      answer: '장기적인 목표 달성과 안정적인 환경 유지에 필요하기 때문입니다.'
    })
    
    chain.push({
      level: 5,
      question: '왜 그 목표와 환경이 중요한가요?',
      answer: '개인의 성장, 안정, 또는 의미 있는 삶을 위해 필요하기 때문입니다.'
    })
  } else {
    // want_to_do
    chain.push({
      level: 1,
      question: `왜 "${task.title}"을(를) 하고 싶나요?`,
      answer: '개인적인 욕구, 관심, 또는 목표가 있기 때문입니다.'
    })
    
    chain.push({
      level: 2,
      question: '왜 이것에 관심이 있나요?',
      answer: '성취감, 즐거움, 또는 성장의 기회를 제공하기 때문입니다.'
    })
    
    chain.push({
      level: 3,
      question: '왜 그런 경험이 필요한가요?',
      answer: '삶의 만족도와 자기실현에 기여하기 때문입니다.'
    })
    
    chain.push({
      level: 4,
      question: '왜 자기실현이 중요한가요?',
      answer: '진정한 행복과 의미 있는 삶을 살기 위함입니다.'
    })
    
    chain.push({
      level: 5,
      question: '왜 의미 있는 삶을 추구하나요?',
      answer: '인간의 근본적인 욕구이며, 후회 없는 삶을 위해서입니다.'
    })
  }
  
  return chain
}

/**
 * 근본 원인 도출
 */
function deriveRootCause(task: Task, chain: WhyChainItem[]): string {
  const lastAnswer = chain[chain.length - 1].answer
  
  if (task.category === 'have_to_do') {
    if (task.importance_score >= 7) {
      return '이 작업은 당신의 핵심 역할과 책임에 직접 연결되어 있으며, 중요한 관계와 목표에 영향을 미칩니다.'
    } else {
      return '이 작업은 현재의 의무와 기대에 따른 것이지만, 장기적 목표와의 연결성을 재검토할 필요가 있습니다.'
    }
  } else {
    if (task.importance_score >= 7) {
      return '이 작업은 당신의 내면적 욕구와 자기실현에 직접 연결되어 있어, 높은 가치를 가집니다.'
    } else {
      return '이 작업은 개인적 관심사이지만, 핵심 가치와의 정렬 정도를 검토해볼 필요가 있습니다.'
    }
  }
}

/**
 * 기여 요인 분석
 */
function analyzeContributingFactors(task: Task): string[] {
  const factors: string[] = []
  
  // 시간 관련 요인
  if (task.deadline) {
    const daysLeft = Math.ceil(
      (new Date(task.deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    )
    if (daysLeft <= 7) {
      factors.push('시간적 압박이 동기 부여/스트레스 요인으로 작용')
    }
  }
  
  // 중요도 요인
  if (task.importance_score >= 7) {
    factors.push('높은 중요도로 인한 책임감')
  }
  
  // 긴급도 요인
  if (task.urgency_score >= 7) {
    factors.push('긴급성으로 인한 우선 처리 필요')
  }
  
  // 카테고리 요인
  if (task.category === 'have_to_do') {
    factors.push('외부 기대와 의무에 의한 동기')
  } else {
    factors.push('내면적 욕구와 관심에 의한 동기')
  }
  
  // 기본 요인
  factors.push('목표 달성에 대한 욕구')
  factors.push('완료 시 예상되는 보상/만족')
  
  return factors
}

/**
 * 실행 가능한 인사이트 도출
 */
function deriveActionableInsights(
  task: Task,
  rootCause: string,
  factors: string[]
): string[] {
  const insights: string[] = []
  
  // 근본 원인 기반 인사이트
  if (rootCause.includes('핵심 역할') || rootCause.includes('내면적 욕구')) {
    insights.push('이 작업은 우선순위를 높게 유지해야 합니다.')
  }
  
  if (rootCause.includes('재검토')) {
    insights.push('이 작업의 필요성과 방법을 다시 검토해보세요.')
  }
  
  // 시간 기반 인사이트
  if (factors.some(f => f.includes('시간적 압박'))) {
    insights.push('마감일을 고려하여 즉시 착수하거나 일정을 조정하세요.')
  }
  
  // 동기 기반 인사이트
  if (task.category === 'have_to_do') {
    insights.push('외부 기대를 명확히 파악하고, 효율적으로 충족하는 방법을 찾으세요.')
  } else {
    insights.push('이 작업이 주는 의미와 즐거움에 집중하여 동기를 유지하세요.')
  }
  
  // 우선순위 인사이트
  if (task.importance_score >= 7 && task.urgency_score >= 7) {
    insights.push('높은 중요도와 긴급도: 다른 모든 것보다 먼저 처리하세요.')
  } else if (task.importance_score >= 7) {
    insights.push('중요하지만 급하지 않음: 계획을 세워 충분한 시간을 확보하세요.')
  } else if (task.urgency_score >= 7) {
    insights.push('급하지만 덜 중요함: 빠르게 처리하되 과도한 시간 투자는 피하세요.')
  }
  
  return insights
}

/**
 * 근본 원인 분석 스킬 (5 Whys)
 */
export async function findRootCause(
  input: FindRootCauseInput
): Promise<SkillResult<FindRootCauseOutput>> {
  try {
    const { task, problemDefinition } = input
    
    // 1. 5 Whys 체인 생성
    const whyChain = generate5WhysChain(task, problemDefinition.problemStatement)
    
    // 2. 근본 원인 도출
    const rootCause = deriveRootCause(task, whyChain)
    
    // 3. 기여 요인 분석
    const contributingFactors = analyzeContributingFactors(task)
    
    // 4. 실행 가능한 인사이트 도출
    const actionableInsights = deriveActionableInsights(task, rootCause, contributingFactors)
    
    return {
      success: true,
      data: {
        whyChain,
        rootCause,
        contributingFactors,
        actionableInsights
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '근본 원인 분석 중 오류가 발생했습니다.'
    }
  }
}

