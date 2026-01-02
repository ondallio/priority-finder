// ============================================
// 에이전트 통합 Export
// ============================================

// 타입
export * from './types'

// 소크라테스 에이전트
export { 
  SocraticAgentImpl, 
  socraticAgent 
} from './socratic'
export { 
  generateQuestion, 
  analyzeAnswer, 
  extractInsights, 
  calculateValueScore,
  allQuestions,
  getQuestionsByPhase,
  getNextPhase,
  phaseNames,
  valueKeywords,
  emotionKeywords
} from './socratic'

// 맥킨지 에이전트
export { 
  McKinseyAgentImpl, 
  mckinseyAgent 
} from './mckinsey'
export {
  defineProblem,
  analyzeContext,
  identifyStakeholders,
  findRootCause,
  createPriorityMatrix,
  calculatePriorityScore,
  quadrantDescriptions
} from './mckinsey'

// One Thing 추천 에이전트
export { 
  PriorityAgentImpl, 
  priorityAgent,
  tierDescriptions
} from './priority'
export {
  aggregateAnalysis,
  rankTasks,
  identifyOneThing,
  generateRecommendation
} from './priority'

