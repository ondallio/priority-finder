export interface ParsedTaskInfo {
    deadline?: string
    priority?: number
    categoryHint?: string
    estimatedHours?: number
    timeString?: string
}

const priorityKeywords = {
    high: ['긴급', '우선', '중요', 'important', 'urgent', 'priority', 'asap', '즉시', '당장'],
    medium: ['보통', '중간', 'medium', 'normal', '보통중요'],
    low: ['여유', '나중에', 'low', 'later', '여유있게', '천천히']
}

const categoryKeywords = {
    work: ['업무', '일', '회사', '워크', 'work', 'job', 'office', 'meeting', '회의'],
    personal: ['개인', '개인적', 'personal', 'home', '집', '가정'],
    study: ['공부', '학습', '스터디', 'study', 'learning', '공부할', '배울'],
    health: ['운동', '건강', '헬스', 'health', 'exercise', 'gym', '병원'],
    urgent: ['긴급', 'urgent', '긴급함']
}

const timeUnits = {
    hours: ['시간', 'hour', 'hr', 'h'],
    minutes: ['분', 'min', 'm'],
    days: ['일', 'day', 'd']
}

export function parseTaskInput(input: string): ParsedTaskInfo {
    const result: ParsedTaskInfo = {}
    const lowerInput = input.toLowerCase()

    result.deadline = extractDeadline(lowerInput)
    result.priority = extractPriority(lowerInput)
    result.categoryHint = extractCategory(lowerInput)
    const timeInfo = extractTimeEstimate(lowerInput)
    result.estimatedHours = timeInfo.hours
    result.timeString = timeInfo.timeString

    return result
}

function extractDeadline(input: string): string | undefined {
    const today = new Date()
    const deadline = new Date(today)
    deadline.setHours(23, 59, 59, 999)

    const patterns = [
        {
            regex: /(오늘|today|당일)/i,
            handler: () => deadline
        },
        {
            regex: /(내일|내일|tomorrow)/i,
            handler: () => {
                deadline.setDate(deadline.getDate() + 1)
                return deadline
            }
        },
        {
            regex: /(모레|after tomorrow|the day after tomorrow)/i,
            handler: () => {
                deadline.setDate(deadline.getDate() + 2)
                return deadline
            }
        },
        {
            regex: /(\d+)일\s*(뒤|후|later|after)/i,
            handler: (match: RegExpMatchArray) => {
                const days = parseInt(match[1])
                deadline.setDate(deadline.getDate() + days)
                return deadline
            }
        },
        {
            regex: /(\d+)\s*주\s*(뒤|후|week|weeks)/i,
            handler: (match: RegExpMatchArray) => {
                const weeks = parseInt(match[1])
                deadline.setDate(deadline.getDate() + (weeks * 7))
                return deadline
            }
        },
        {
            regex: /(다음\s*주|next\s*week)/i,
            handler: () => {
                deadline.setDate(deadline.getDate() + 7)
                return deadline
            }
        },
        {
            regex: /(다음\s*달|next\s*month)/i,
            handler: () => {
                deadline.setMonth(deadline.getMonth() + 1)
                return deadline
            }
        },
        {
            regex: /([월화수목금토일])(요일|요)/i,
            handler: (match: RegExpMatchArray) => {
                const dayMap: Record<string, number> = {
                    '월': 1, '화': 2, '수': 3, '목': 4, '금': 5, '토': 6, '일': 0
                }
                const targetDay = dayMap[match[1]]
                const currentDay = today.getDay()
                let daysUntil = targetDay - currentDay
                if (daysUntil <= 0) {
                    daysUntil += 7
                }
                deadline.setDate(deadline.getDate() + daysUntil)
                return deadline
            }
        },
        {
            regex: /(\d{4})[-/\.](\d{1,2})[-/\.](\d{1,2})/,
            handler: (match: RegExpMatchArray) => {
                const year = parseInt(match[1])
                const month = parseInt(match[2]) - 1
                const day = parseInt(match[3])
                return new Date(year, month, day, 23, 59, 59, 999)
            }
        },
        {
            regex: /(\d{1,2})[-/\.](\d{1,2})/,
            handler: (match: RegExpMatchArray) => {
                const month = parseInt(match[1]) - 1
                const day = parseInt(match[2])
                const year = today.getFullYear()
                const date = new Date(year, month, day, 23, 59, 59, 999)
                if (date < today) {
                    date.setFullYear(year + 1)
                }
                return date
            }
        }
    ]

    for (const { regex, handler } of patterns) {
        const match = input.match(regex)
        if (match) {
            return handler(match).toISOString()
        }
    }

    return undefined
}

function extractPriority(input: string): number | undefined {
    for (const [level, keywords] of Object.entries(priorityKeywords)) {
        for (const keyword of keywords) {
            if (input.includes(keyword)) {
                switch (level) {
                    case 'high': return 9
                    case 'medium': return 5
                    case 'low': return 2
                }
            }
        }
    }
    return undefined
}

function extractCategory(input: string): string | undefined {
    for (const [category, keywords] of Object.entries(categoryKeywords)) {
        for (const keyword of keywords) {
            if (input.includes(keyword)) {
                return category
            }
        }
    }
    return undefined
}

function extractTimeEstimate(input: string): { hours: number; timeString: string } {
    const patterns = [
        {
            regex: /(\d+)\s*(시간|hour|hr|h)/i,
            hoursMultiplier: 1
        },
        {
            regex: /(\d+)\s*(분|min|m)/i,
            hoursMultiplier: 1/60
        },
        {
            regex: /(\d+)\s*(일|day|d)/i,
            hoursMultiplier: 8
        }
    ]

    let totalHours = 0
    let timeString = ''

    for (const { regex, hoursMultiplier } of patterns) {
        const matches = input.matchAll(new RegExp(regex, 'gi'))
        for (const match of matches) {
            const value = parseFloat(match[1])
            totalHours += value * hoursMultiplier
        }
    }

    if (totalHours > 0) {
        if (totalHours >= 1) {
            timeString = `${Math.round(totalHours * 10) / 10}시간`
        } else {
            timeString = `${Math.round(totalHours * 60)}분`
        }
    }

    return { hours: totalHours, timeString }
}

export function getPrioritySuggestion(priority: number): string {
    if (priority >= 8) return '긴급'
    if (priority >= 6) return '높음'
    if (priority >= 4) return '보통'
    if (priority >= 2) return '낮음'
    return '매우 낮음'
}

export function formatDeadline(deadline: string): string {
    const date = new Date(deadline)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date(today)
    nextWeek.setDate(nextWeek.getDate() + 7)

    date.setHours(0, 0, 0, 0)

    if (date.getTime() === today.getTime()) return '오늘'
    if (date.getTime() === tomorrow.getTime()) return '내일'
    if (date.getTime() <= nextWeek.getTime()) {
        const days = Math.floor((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        return `${days}일 후`
    }

    return date.toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })
}
