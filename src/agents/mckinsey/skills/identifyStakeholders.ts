// ============================================
// 스킬: 이해관계자 분석
// ============================================

import { Task } from '@/lib/supabase'
import {
  IdentifyStakeholdersInput,
  IdentifyStakeholdersOutput,
  Stakeholder,
  SkillResult
} from '../../types'

/**
 * 기본 이해관계자 식별
 */
function identifyBaseStakeholders(task: Task): Stakeholder[] {
  const stakeholders: Stakeholder[] = []
  
  // 나 자신 (항상 포함)
  stakeholders.push({
    name: '나 (작업 수행자)',
    role: 'beneficiary',
    impact: 'high',
    interest: 'high',
    strategy: '동기 부여 유지, 리소스 확보'
  })
  
  // 카테고리별 이해관계자
  if (task.category === 'have_to_do') {
    stakeholders.push({
      name: '요청자/의뢰인',
      role: 'influencer',
      impact: 'high',
      interest: 'high',
      strategy: '기대 사항 명확화, 정기적 소통'
    })
    
    stakeholders.push({
      name: '결과물 수혜자',
      role: 'beneficiary',
      impact: 'medium',
      interest: 'high',
      strategy: '니즈 파악, 피드백 수집'
    })
  }
  
  return stakeholders
}

/**
 * 태스크 내용에서 추가 이해관계자 추출
 */
function extractAdditionalStakeholders(task: Task): Stakeholder[] {
  const additionalStakeholders: Stakeholder[] = []
  const text = `${task.title} ${task.description || ''}`.toLowerCase()
  
  // 키워드 기반 이해관계자 식별
  const stakeholderPatterns: { pattern: RegExp; stakeholder: Omit<Stakeholder, 'strategy'> & { strategy: string } }[] = [
    {
      pattern: /팀|동료|협업/,
      stakeholder: {
        name: '팀원/동료',
        role: 'supporter',
        impact: 'medium',
        interest: 'medium',
        strategy: '협력 요청, 역할 분담'
      }
    },
    {
      pattern: /상사|매니저|보고/,
      stakeholder: {
        name: '상사/관리자',
        role: 'influencer',
        impact: 'high',
        interest: 'medium',
        strategy: '진행 상황 보고, 승인 획득'
      }
    },
    {
      pattern: /고객|클라이언트|사용자/,
      stakeholder: {
        name: '고객/사용자',
        role: 'beneficiary',
        impact: 'high',
        interest: 'high',
        strategy: '요구사항 충족, 만족도 확인'
      }
    },
    {
      pattern: /가족|부모|배우자/,
      stakeholder: {
        name: '가족',
        role: 'supporter',
        impact: 'low',
        interest: 'medium',
        strategy: '이해 구하기, 시간 조율'
      }
    },
    {
      pattern: /파트너|협력사|외부/,
      stakeholder: {
        name: '외부 파트너',
        role: 'supporter',
        impact: 'medium',
        interest: 'medium',
        strategy: '일정 조율, 명확한 커뮤니케이션'
      }
    }
  ]
  
  for (const { pattern, stakeholder } of stakeholderPatterns) {
    if (pattern.test(text)) {
      additionalStakeholders.push(stakeholder)
    }
  }
  
  return additionalStakeholders
}

/**
 * 잠재적 방해 요소 식별
 */
function identifyBlockers(task: Task): Stakeholder[] {
  const blockers: Stakeholder[] = []
  
  // 시간 제약이 심하면 다른 작업들이 blocker
  if (task.urgency_score >= 8) {
    blockers.push({
      name: '경쟁하는 다른 작업들',
      role: 'blocker',
      impact: 'medium',
      interest: 'low',
      strategy: '우선순위 재조정, 일부 연기'
    })
  }
  
  // 중요도가 높은데 준비가 안 되어 있으면
  if (task.importance_score >= 8 && task.category === 'have_to_do') {
    blockers.push({
      name: '불명확한 요구사항',
      role: 'blocker',
      impact: 'high',
      interest: 'low',
      strategy: '요구사항 명확화 우선 진행'
    })
  }
  
  return blockers
}

/**
 * 핵심 관계 도출
 */
function deriveKeyRelationships(stakeholders: Stakeholder[]): string[] {
  const relationships: string[] = []
  
  const highImpact = stakeholders.filter(s => s.impact === 'high')
  const supporters = stakeholders.filter(s => s.role === 'supporter')
  const blockers = stakeholders.filter(s => s.role === 'blocker')
  
  if (highImpact.length > 0) {
    relationships.push(
      `핵심 관계: ${highImpact.map(s => s.name).join(', ')}와의 관계 관리 중요`
    )
  }
  
  if (supporters.length > 0) {
    relationships.push(
      `지원 관계: ${supporters.map(s => s.name).join(', ')}의 협력 활용 가능`
    )
  }
  
  if (blockers.length > 0) {
    relationships.push(
      `주의 필요: ${blockers.map(s => s.name).join(', ')} - 사전 대응 필요`
    )
  }
  
  if (relationships.length === 0) {
    relationships.push('특별히 관리해야 할 복잡한 관계 없음')
  }
  
  return relationships
}

/**
 * 이해관계자 분석 스킬
 */
export async function identifyStakeholders(
  input: IdentifyStakeholdersInput
): Promise<SkillResult<IdentifyStakeholdersOutput>> {
  try {
    const { task } = input
    
    // 1. 기본 이해관계자 식별
    const baseStakeholders = identifyBaseStakeholders(task)
    
    // 2. 추가 이해관계자 추출
    const additionalStakeholders = extractAdditionalStakeholders(task)
    
    // 3. 잠재적 방해 요소 식별
    const blockers = identifyBlockers(task)
    
    // 4. 모든 이해관계자 합치기 (중복 제거)
    const allStakeholders = [...baseStakeholders, ...additionalStakeholders, ...blockers]
    const uniqueStakeholders = allStakeholders.filter((s, index, self) =>
      index === self.findIndex(t => t.name === s.name)
    )
    
    // 5. 핵심 관계 도출
    const keyRelationships = deriveKeyRelationships(uniqueStakeholders)
    
    return {
      success: true,
      data: {
        stakeholders: uniqueStakeholders,
        keyRelationships
      }
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '이해관계자 분석 중 오류가 발생했습니다.'
    }
  }
}

