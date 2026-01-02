// ============================================
// 에이전트 공통 타입 정의
// ============================================

import { Task } from '@/lib/supabase'

// ============================================
// 기본 타입
// ============================================

export interface Answer {
  questionId: string
  question: string
  answer: string
  timestamp: string
}

export interface SkillResult<T> {
  success: boolean
  data?: T
  error?: string
}

// ============================================
// 소크라테스 에이전트 타입
// ============================================

export type QuestionPhase = 'purpose' | 'consequence' | 'value' | 'priority'
export type QuestionType = 'why' | 'what_if' | 'how' | 'compare'
export type Sentiment = 'positive' | 'negative' | 'neutral' | 'conflicted'
export type FollowUpSuggestion = 'deeper' | 'different_angle' | 'move_next'

export interface GenerateQuestionInput {
  task: Task
  previousAnswers: Answer[]
  questionPhase: QuestionPhase
}

export interface GenerateQuestionOutput {
  questionId: string
  question: string
  questionType: QuestionType
  phase: QuestionPhase
  depth: number // 1-5 깊이 레벨
}

export interface AnalyzeAnswerInput {
  question: string
  answer: string
  task: Task
}

export interface AnalyzeAnswerOutput {
  sentiment: Sentiment
  keyPhrases: string[]
  emotionalIntensity: number // 0-10
  suggestedFollowUp: FollowUpSuggestion
  extractedValues: string[]
}

export interface ExtractInsightsInput {
  task: Task
  allAnswers: Answer[]
}

export interface ExtractInsightsOutput {
  coreMotivation: string
  hiddenFears: string[]
  trueValues: string[]
  conflictingDesires: string[]
  recommendation: string
}

export interface CalculateValueScoreInput {
  insights: ExtractInsightsOutput
  task: Task
}

export interface ValueScoreBreakdown {
  factor: string
  score: number
  reason: string
}

export interface CalculateValueScoreOutput {
  intrinsicValue: number // 내재적 가치 (0-10)
  alignmentScore: number // 가치 정렬도 (0-10)
  emotionalWeight: number // 감정적 무게 (0-10)
  totalValueScore: number // 종합 점수 (0-10)
  breakdown: ValueScoreBreakdown[]
}

export interface SocraticSessionState {
  taskId: string
  currentPhase: QuestionPhase
  currentQuestionIndex: number
  answers: Answer[]
  isCompleted: boolean
  valueScore?: CalculateValueScoreOutput
  insights?: ExtractInsightsOutput
}

// ============================================
// 맥킨지 에이전트 타입
// ============================================

export interface DefineProblemInput {
  task: Task
  userContext?: string
}

export interface DefineProblemOutput {
  problemStatement: string
  scope: {
    inScope: string[]
    outOfScope: string[]
  }
  successCriteria: string[]
  constraints: string[]
  assumptions: string[]
}

export interface AnalyzeContextInput {
  task: Task
  problemDefinition: DefineProblemOutput
}

export interface AnalyzeContextOutput {
  what: string
  why: string
  who: string[]
  when: string
  where: string
  how: string
  resources: {
    available: string[]
    needed: string[]
  }
}

export interface Stakeholder {
  name: string
  role: 'beneficiary' | 'influencer' | 'blocker' | 'supporter'
  impact: 'high' | 'medium' | 'low'
  interest: 'high' | 'medium' | 'low'
  strategy: string
}

export interface IdentifyStakeholdersInput {
  task: Task
  context: AnalyzeContextOutput
}

export interface IdentifyStakeholdersOutput {
  stakeholders: Stakeholder[]
  keyRelationships: string[]
}

export interface WhyChainItem {
  level: number
  question: string
  answer: string
}

export interface FindRootCauseInput {
  task: Task
  problemDefinition: DefineProblemOutput
}

export interface FindRootCauseOutput {
  whyChain: WhyChainItem[]
  rootCause: string
  contributingFactors: string[]
  actionableInsights: string[]
}

export type Quadrant = 'do_first' | 'schedule' | 'delegate' | 'eliminate'

export interface PriorityFactor {
  factor: string
  weight: number
  score: number
}

export interface CreatePriorityMatrixInput {
  task: Task
  allAnalysis: {
    problem: DefineProblemOutput
    context: AnalyzeContextOutput
    rootCause: FindRootCauseOutput
  }
}

export interface CreatePriorityMatrixOutput {
  importance: number // 1-10
  urgency: number // 1-10
  quadrant: Quadrant
  importanceFactors: PriorityFactor[]
  urgencyFactors: PriorityFactor[]
}

export interface PriorityScoreBreakdown {
  category: string
  weight: number
  score: number
  contribution: number
}

export interface CalculatePriorityScoreInput {
  task: Task
  matrix: CreatePriorityMatrixOutput
  stakeholders: IdentifyStakeholdersOutput
}

export interface CalculatePriorityScoreOutput {
  finalScore: number // 0-100
  confidence: number // 신뢰도 0-100
  breakdown: PriorityScoreBreakdown[]
  recommendation: string
}

export interface McKinseyAnalysisState {
  taskId: string
  problemDefinition?: DefineProblemOutput
  contextAnalysis?: AnalyzeContextOutput
  stakeholders?: IdentifyStakeholdersOutput
  rootCause?: FindRootCauseOutput
  priorityMatrix?: CreatePriorityMatrixOutput
  priorityScore?: CalculatePriorityScoreOutput
  isCompleted: boolean
}

// ============================================
// One Thing 추천 에이전트 타입
// ============================================

export interface AggregateAnalysisInput {
  task: Task
  socraticResult?: {
    valueScore: CalculateValueScoreOutput
    insights: ExtractInsightsOutput
  }
  mckinseyResult?: {
    priorityScore: CalculatePriorityScoreOutput
    matrix: CreatePriorityMatrixOutput
  }
}

export interface AggregateAnalysisOutput {
  combinedScore: number // 종합 점수 0-100
  scoreBreakdown: {
    socraticWeight: number
    mckinseyWeight: number
    socraticScore: number
    mckinseyScore: number
  }
  strengthAreas: string[]
  concernAreas: string[]
  overallAssessment: string
}

export interface RankedTask {
  task: Task
  rank: number
  score: number
  gap: number
  highlights: string[]
}

export type TaskTier = 'critical' | 'high' | 'medium' | 'low'

export interface TierGroup {
  tier: TaskTier
  tasks: Task[]
}

export interface RankTasksInput {
  tasks: Task[]
  analyses: Map<string, AggregateAnalysisOutput>
}

export interface RankTasksOutput {
  rankedTasks: RankedTask[]
  tierGroups: TierGroup[]
}

export type RiskTolerance = 'high' | 'medium' | 'low'
export type TimeHorizon = 'short' | 'medium' | 'long'
export type EnergyLevel = 'high' | 'medium' | 'low'

export interface UserPreferences {
  riskTolerance: RiskTolerance
  timeHorizon: TimeHorizon
  energyLevel: EnergyLevel
}

export interface DecisionFactor {
  factor: string
  weight: number
  reasoning: string
}

export interface IdentifyOneThingInput {
  rankedTasks: RankTasksOutput
  userPreferences?: UserPreferences
}

export interface IdentifyOneThingOutput {
  oneThing: Task
  confidence: number // 확신도 0-100
  alternativeOptions: Task[]
  decisionFactors: DecisionFactor[]
  timingAdvice: string
}

export interface ReasoningPoint {
  point: string
  explanation: string
}

export interface ActionStep {
  step: number
  action: string
  timeEstimate: string
}

export interface GenerateRecommendationInput {
  oneThing: IdentifyOneThingOutput
  originalTask: Task
  allInsights: {
    socratic?: ExtractInsightsOutput
    mckinsey?: CalculatePriorityScoreOutput
  }
}

export interface GenerateRecommendationOutput {
  headline: string
  summary: string
  reasoning: ReasoningPoint[]
  actionSteps: ActionStep[]
  motivationalMessage: string
  warningNotes?: string[]
}

// ============================================
// 에이전트 인터페이스
// ============================================

export interface SocraticAgent {
  generateQuestion: (input: GenerateQuestionInput) => Promise<SkillResult<GenerateQuestionOutput>>
  analyzeAnswer: (input: AnalyzeAnswerInput) => Promise<SkillResult<AnalyzeAnswerOutput>>
  extractInsights: (input: ExtractInsightsInput) => Promise<SkillResult<ExtractInsightsOutput>>
  calculateValueScore: (input: CalculateValueScoreInput) => Promise<SkillResult<CalculateValueScoreOutput>>
}

export interface McKinseyAgent {
  defineProblem: (input: DefineProblemInput) => Promise<SkillResult<DefineProblemOutput>>
  analyzeContext: (input: AnalyzeContextInput) => Promise<SkillResult<AnalyzeContextOutput>>
  identifyStakeholders: (input: IdentifyStakeholdersInput) => Promise<SkillResult<IdentifyStakeholdersOutput>>
  findRootCause: (input: FindRootCauseInput) => Promise<SkillResult<FindRootCauseOutput>>
  createPriorityMatrix: (input: CreatePriorityMatrixInput) => Promise<SkillResult<CreatePriorityMatrixOutput>>
  calculatePriorityScore: (input: CalculatePriorityScoreInput) => Promise<SkillResult<CalculatePriorityScoreOutput>>
}

export interface PriorityAgent {
  aggregateAnalysis: (input: AggregateAnalysisInput) => Promise<SkillResult<AggregateAnalysisOutput>>
  rankTasks: (input: RankTasksInput) => Promise<SkillResult<RankTasksOutput>>
  identifyOneThing: (input: IdentifyOneThingInput) => Promise<SkillResult<IdentifyOneThingOutput>>
  generateRecommendation: (input: GenerateRecommendationInput) => Promise<SkillResult<GenerateRecommendationOutput>>
}

