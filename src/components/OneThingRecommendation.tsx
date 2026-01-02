'use client'

import { useState } from 'react'
import { Task } from '@/lib/supabase'
import { koreanClasses } from '@/lib/utils'
import { 
  Star,
  Trophy,
  Clock,
  ArrowRight,
  AlertCircle,
  Sparkles,
  ChevronDown,
  ChevronUp
} from 'lucide-react'
import type { 
  GenerateRecommendationOutput,
  RankTasksOutput,
  TaskTier
} from '@/agents/types'
import { tierDescriptions } from '@/agents/priority/skills/rankTasks'

interface OneThingRecommendationProps {
  oneThing: Task
  recommendation: GenerateRecommendationOutput
  rankedTasks?: RankTasksOutput
  onSelectTask?: (task: Task) => void
  onMarkAsOneThing?: (task: Task) => void
}

const tierColors: Record<TaskTier, string> = {
  critical: 'bg-red-100 text-red-800 border-red-200',
  high: 'bg-orange-100 text-orange-800 border-orange-200',
  medium: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  low: 'bg-gray-100 text-gray-800 border-gray-200'
}

export default function OneThingRecommendation({
  oneThing,
  recommendation,
  rankedTasks,
  onSelectTask,
  onMarkAsOneThing
}: OneThingRecommendationProps) {
  const [showRanking, setShowRanking] = useState(false)
  const [showActionSteps, setShowActionSteps] = useState(true)

  return (
    <div className="space-y-6">
      {/* 메인 추천 카드 */}
      <div className="bg-gray-900 text-white p-8">
        <div className="flex items-center space-x-2 mb-4">
          <Trophy className="w-6 h-6 text-yellow-400" />
          <h2 className={`${koreanClasses.heading} text-xl text-white`}>
            {recommendation.headline}
          </h2>
        </div>
        
        {/* One Thing */}
        <div className="bg-white/10 border border-white/20 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <Star className="w-5 h-5 text-yellow-400 fill-yellow-400" />
              <span className="text-yellow-400 text-sm font-medium">ONE THING</span>
            </div>
            {oneThing.deadline && (
              <div className="flex items-center space-x-1 text-gray-400 text-sm">
                <Clock className="w-4 h-4" />
                <span>{new Date(oneThing.deadline).toLocaleDateString('ko-KR')}</span>
              </div>
            )}
          </div>
          
          <h3 className="text-2xl font-bold mb-2">{oneThing.title}</h3>
          {oneThing.description && (
            <p className="text-gray-300 text-sm">{oneThing.description}</p>
          )}
        </div>
        
        {/* 요약 */}
        <p className="text-gray-300 mb-6">
          {recommendation.summary}
        </p>
        
        {/* 액션 버튼 */}
        <div className="flex space-x-4">
          <button
            onClick={() => onMarkAsOneThing?.(oneThing)}
            className="flex-1 bg-white text-gray-900 py-3 px-6 font-medium hover:bg-gray-100 transition-colors flex items-center justify-center space-x-2"
          >
            <Sparkles className="w-5 h-5" />
            <span>이것에 집중하기</span>
          </button>
          <button
            onClick={() => setShowActionSteps(!showActionSteps)}
            className="bg-white/10 border border-white/20 py-3 px-4 hover:bg-white/20 transition-colors"
          >
            {showActionSteps ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>
      </div>
      
      {/* 액션 스텝 */}
      {showActionSteps && (
        <div className={koreanClasses.card}>
          <h3 className={`${koreanClasses.heading} text-lg mb-4`}>
            실행 단계
          </h3>
          
          <div className="space-y-4">
            {recommendation.actionSteps.map((step, index) => (
              <div key={index} className="flex items-start space-x-4">
                <div className="bg-gray-900 text-white w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 font-medium">
                  {step.step}
                </div>
                <div className="flex-1">
                  <p className={koreanClasses.body}>{step.action}</p>
                  <p className={koreanClasses.caption}>{step.timeEstimate}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* 추천 이유 */}
      <div className={koreanClasses.card}>
        <h3 className={`${koreanClasses.heading} text-lg mb-4`}>
          왜 이 일인가요?
        </h3>
        
        <div className="space-y-4">
          {recommendation.reasoning.map((reason, index) => (
            <div key={index} className="flex items-start space-x-3">
              <ArrowRight className="w-4 h-4 mt-1 text-gray-400 flex-shrink-0" />
              <div>
                <p className={`${koreanClasses.body} font-medium`}>{reason.point}</p>
                <p className={`${koreanClasses.caption}`}>{reason.explanation}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* 경고 노트 */}
      {recommendation.warningNotes && recommendation.warningNotes.length > 0 && (
        <div className="bg-yellow-50 border border-yellow-200 p-4">
          <div className="flex items-center space-x-2 mb-2">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <h4 className="font-medium text-yellow-800">주의사항</h4>
          </div>
          <ul className="space-y-1">
            {recommendation.warningNotes.map((note, index) => (
              <li key={index} className="text-sm text-yellow-700">{note}</li>
            ))}
          </ul>
        </div>
      )}
      
      {/* 동기 부여 메시지 */}
      <div className="bg-blue-50 border border-blue-200 p-6 text-center">
        <Sparkles className="w-8 h-8 text-blue-500 mx-auto mb-2" />
        <p className={`${koreanClasses.body} text-blue-800 text-lg`}>
          {recommendation.motivationalMessage}
        </p>
      </div>
      
      {/* 전체 순위 (접이식) */}
      {rankedTasks && rankedTasks.rankedTasks.length > 1 && (
        <div className={koreanClasses.card}>
          <button
            onClick={() => setShowRanking(!showRanking)}
            className="w-full flex items-center justify-between"
          >
            <h3 className={`${koreanClasses.heading} text-lg`}>
              전체 우선순위 순위
            </h3>
            {showRanking ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
          
          {showRanking && (
            <div className="mt-4 space-y-2">
              {rankedTasks.rankedTasks.map((ranked) => (
                <div
                  key={ranked.task.id}
                  onClick={() => onSelectTask?.(ranked.task)}
                  className={`flex items-center justify-between p-3 border cursor-pointer hover:bg-gray-50 transition-colors
                    ${ranked.task.id === oneThing.id ? 'bg-gray-900 text-white hover:bg-gray-800' : ''}`}
                >
                  <div className="flex items-center space-x-3">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center text-sm font-medium
                      ${ranked.task.id === oneThing.id ? 'bg-yellow-400 text-gray-900' : 'bg-gray-200 text-gray-700'}`}>
                      {ranked.rank}
                    </span>
                    <span className={ranked.task.id === oneThing.id ? 'font-medium' : ''}>
                      {ranked.task.title}
                    </span>
                  </div>
                  <span className={`text-sm ${ranked.task.id === oneThing.id ? 'text-yellow-400' : 'text-gray-500'}`}>
                    {ranked.score}점
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      
      {/* 티어 그룹 */}
      {rankedTasks && rankedTasks.tierGroups.length > 0 && showRanking && (
        <div className={koreanClasses.card}>
          <h3 className={`${koreanClasses.heading} text-lg mb-4`}>
            우선순위 티어
          </h3>
          
          <div className="space-y-3">
            {rankedTasks.tierGroups.map((group) => (
              <div key={group.tier} className={`p-3 border ${tierColors[group.tier]}`}>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{tierDescriptions[group.tier].name}</span>
                  <span className="text-sm">{group.tasks.length}개</span>
                </div>
                <p className="text-xs opacity-75">
                  {tierDescriptions[group.tier].description}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

