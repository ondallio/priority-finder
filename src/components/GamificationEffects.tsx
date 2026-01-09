'use client'

import { useEffect, useRef } from 'react'
import ReactDOM from 'react-dom'

interface ConfettiProps {
    isActive: boolean
    onComplete?: () => void
}

interface Particle {
    x: number
    y: number
    vx: number
    vy: number
    rotation: number
    rotationSpeed: number
    color: string
    size: number
    opacity: number
}

export function Confetti({ isActive, onComplete }: ConfettiProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const particlesRef = useRef<Particle[]>([])
    const animationRef = useRef<number | null>(null)

    const colors = [
        '#6366f1', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6',
        '#06b6d4', '#f97316', '#84cc16'
    ]

    useEffect(() => {
        if (!isActive || !canvasRef.current) return

        const canvas = canvasRef.current
        const ctx = canvas.getContext('2d')
        if (!ctx) return

        const resize = () => {
            canvas.width = window.innerWidth
            canvas.height = window.innerHeight
        }
        resize()
        window.addEventListener('resize', resize)

        const centerX = canvas.width / 2
        const centerY = canvas.height / 2

        for (let i = 0; i < 150; i++) {
            const angle = Math.random() * Math.PI * 2
            const velocity = Math.random() * 15 + 5
            particlesRef.current.push({
                x: centerX,
                y: centerY,
                vx: Math.cos(angle) * velocity,
                vy: Math.sin(angle) * velocity - 5,
                rotation: Math.random() * 360,
                rotationSpeed: (Math.random() - 0.5) * 10,
                color: colors[Math.floor(Math.random() * colors.length)],
                size: Math.random() * 10 + 5,
                opacity: 1
            })
        }

        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height)

            particlesRef.current.forEach((p, index) => {
                p.x += p.vx
                p.y += p.vy
                p.vy += 0.3
                p.rotation += p.rotationSpeed
                p.opacity -= 0.01

                if (p.opacity <= 0) {
                    particlesRef.current.splice(index, 1)
                    return
                }

                ctx.save()
                ctx.translate(p.x, p.y)
                ctx.rotate((p.rotation * Math.PI) / 180)
                ctx.globalAlpha = p.opacity
                ctx.fillStyle = p.color

                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)

                ctx.restore()
            })

            if (particlesRef.current.length > 0) {
                animationRef.current = requestAnimationFrame(animate)
            } else {
                onComplete?.()
            }
        }

        animationRef.current = requestAnimationFrame(animate)

        return () => {
            window.removeEventListener('resize', resize)
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current)
            }
        }
    }, [isActive])

    if (!isActive) return null

    return ReactDOM.createPortal(
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-[100]"
            style={{ background: 'transparent' }}
        />,
        document.body
    )
}

export function LevelUpAnimation({ level }: { level: number }) {
    return (
        <div className="fixed inset-0 flex items-center justify-center z-[100] pointer-events-none animate-in fade-in zoom-in duration-300">
            <div className="text-center animate-bounce">
                <div className="text-8xl mb-4">🎉</div>
                <div className="bg-[var(--v2-text-ink)] text-white px-8 py-4 rounded-2xl shadow-2xl">
                    <div className="text-2xl font-bold mb-1">LEVEL UP!</div>
                    <div className="text-4xl font-serif">{level}</div>
                </div>
            </div>
        </div>
    )
}

export function BadgeUnlocked({ badge }: { badge: { name: string; icon: string; description: string } }) {
    return (
        <div className="fixed top-20 right-8 z-[100] max-w-sm animate-in slide-in-from-right-4 duration-500">
            <div className="bg-white rounded-2xl shadow-2xl border border-[var(--v2-border-wash)] p-6">
                <div className="flex items-start space-x-4">
                    <div className="text-5xl animate-bounce">{badge.icon}</div>
                    <div>
                        <div className="text-xs font-semibold text-[var(--v2-text-muted)] uppercase tracking-widest mb-1">
                            뱃지 획득!
                        </div>
                        <div className="text-lg font-bold text-[var(--v2-text-ink)] mb-1">{badge.name}</div>
                        <div className="text-sm text-[var(--v2-text-muted)]">{badge.description}</div>
                    </div>
                </div>
            </div>
        </div>
    )
}
