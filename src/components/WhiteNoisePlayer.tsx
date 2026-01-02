'use client'

import { useState, useRef, useEffect } from 'react'
import { Headphones, Volume2, CloudRain, Flame, Coffee, X } from 'lucide-react'

// Using free sound sources (placeholders for now, would replace with actual assets in prod)
// For this demo, we'll try to use reliable online samples or just simulate the UI if offline.
// Using short loops from common CDN or placeholders.
const SOUNDS = [
    { id: 'rain', label: 'Rain', icon: CloudRain, url: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c8a73467.mp3?filename=soft-rain-ambient-111154.mp3' },
    { id: 'fire', label: 'Fire', icon: Flame, url: 'https://cdn.pixabay.com/download/audio/2021/08/09/audio_0dcdd05c08.mp3?filename=crackling-fireplace-nature-sounds-8012.mp3' },
    { id: 'cafe', label: 'Cafe', icon: Coffee, url: 'https://cdn.pixabay.com/download/audio/2021/08/04/audio_17e3be93c9.mp3?filename=people-talking-in-a-small-cafe-6346.mp3' },
]

export default function WhiteNoisePlayer() {
    const [isOpen, setIsOpen] = useState(false)
    const [activeSound, setActiveSound] = useState<string | null>(null)
    const [volume, setVolume] = useState(0.5)
    const audioRef = useRef<HTMLAudioElement | null>(null)

    useEffect(() => {
        // Cleanup on unmount
        return () => {
            if (audioRef.current) {
                audioRef.current.pause()
                audioRef.current = null
            }
        }
    }, [])

    const toggleSound = (soundId: string) => {
        if (activeSound === soundId) {
            // Stop
            audioRef.current?.pause()
            setActiveSound(null)
        } else {
            // Play new
            if (audioRef.current) {
                audioRef.current.pause()
            }
            const sound = SOUNDS.find(s => s.id === soundId)
            if (sound) {
                audioRef.current = new Audio(sound.url)
                audioRef.current.loop = true
                audioRef.current.volume = volume
                audioRef.current.play().catch(e => console.error("Audio play failed", e))
                setActiveSound(soundId)
            }
        }
    }

    const handleVolumeChange = (newVolume: number) => {
        setVolume(newVolume)
        if (audioRef.current) {
            audioRef.current.volume = newVolume
        }
    }

    return (
        <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end space-y-4">
            {isOpen && (
                <div className="bg-white/90 backdrop-blur-md border border-[var(--v2-border-wash)] rounded-2xl shadow-xl p-4 w-48 animate-in slide-in-from-bottom-2 fade-in duration-300">
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-xs font-semibold text-[var(--v2-text-muted)] uppercase tracking-wider">Sound</span>
                        <button onClick={() => setIsOpen(false)} className="text-[var(--v2-text-muted)] hover:text-gray-900">
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <div className="space-y-2 mb-4">
                        {SOUNDS.map((sound) => {
                            const Icon = sound.icon
                            const isActive = activeSound === sound.id
                            return (
                                <button
                                    key={sound.id}
                                    onClick={() => toggleSound(sound.id)}
                                    className={`w-full flex items-center space-x-3 p-2 rounded-lg transition-all ${isActive
                                            ? 'bg-[var(--v2-text-ink)] text-white shadow-md'
                                            : 'hover:bg-gray-100 text-[var(--v2-text-ink)]'
                                        }`}
                                >
                                    <Icon className="w-4 h-4" />
                                    <span className="text-sm font-medium">{sound.label}</span>
                                    {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />}
                                </button>
                            )
                        })}
                    </div>

                    {/* Volume Slider */}
                    <div className="flex items-center space-x-2 px-1">
                        <Volume2 className="w-3 h-3 text-[var(--v2-text-muted)]" />
                        <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.1"
                            value={volume}
                            onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                            className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[var(--v2-text-ink)]"
                        />
                    </div>
                </div>
            )}

            <button
                onClick={() => setIsOpen(!isOpen)}
                className={`p-4 rounded-full shadow-lg transition-all duration-300 ${isOpen || activeSound
                        ? 'bg-[var(--v2-text-ink)] text-white rotate-0'
                        : 'bg-white text-[var(--v2-text-ink)] hover:bg-gray-50 border border-[var(--v2-border-wash)]'
                    }`}
            >
                {activeSound ? (
                    <div className="relative">
                        <Headphones className="w-6 h-6 animate-pulse" />
                        <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                        </span>
                    </div>
                ) : (
                    <Headphones className="w-6 h-6" />
                )}
            </button>
        </div>
    )
}
