'use client'

import { useState } from 'react'
import { Category } from '@/lib/supabase'
import { Plus, X, Check, Trash2, Edit2, User, Briefcase, BookOpen, AlertTriangle, Heart, Tag, Star, Home, Zap } from 'lucide-react'

interface CategoryManagerProps {
    categories: Category[]
    onCategoriesChange: (categories: Category[]) => void
    isOpen: boolean
    onClose: () => void
}

// 사용 가능한 아이콘 목록
const AVAILABLE_ICONS = [
    { name: 'User', icon: User },
    { name: 'Briefcase', icon: Briefcase },
    { name: 'BookOpen', icon: BookOpen },
    { name: 'AlertTriangle', icon: AlertTriangle },
    { name: 'Heart', icon: Heart },
    { name: 'Tag', icon: Tag },
    { name: 'Star', icon: Star },
    { name: 'Home', icon: Home },
    { name: 'Zap', icon: Zap },
]

// 사용 가능한 색상 팔레트
const AVAILABLE_COLORS = [
    '#ef4444', // red
    '#f97316', // orange
    '#f59e0b', // amber
    '#eab308', // yellow
    '#84cc16', // lime
    '#22c55e', // green
    '#10b981', // emerald
    '#14b8a6', // teal
    '#06b6d4', // cyan
    '#0ea5e9', // sky
    '#3b82f6', // blue
    '#6366f1', // indigo
    '#8b5cf6', // violet
    '#a855f7', // purple
    '#d946ef', // fuchsia
    '#ec4899', // pink
]

export function getIconComponent(iconName?: string) {
    const found = AVAILABLE_ICONS.find(i => i.name === iconName)
    return found?.icon || Tag
}

export default function CategoryManager({
    categories,
    onCategoriesChange,
    isOpen,
    onClose
}: CategoryManagerProps) {
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editName, setEditName] = useState('')
    const [editColor, setEditColor] = useState('')
    const [editIcon, setEditIcon] = useState('')

    const [isAdding, setIsAdding] = useState(false)
    const [newName, setNewName] = useState('')
    const [newColor, setNewColor] = useState(AVAILABLE_COLORS[0])
    const [newIcon, setNewIcon] = useState('Tag')

    if (!isOpen) return null

    const handleStartEdit = (category: Category) => {
        setEditingId(category.id)
        setEditName(category.name)
        setEditColor(category.color)
        setEditIcon(category.icon || 'Tag')
    }

    const handleSaveEdit = () => {
        if (!editingId || !editName.trim()) return

        const updated = categories.map(cat =>
            cat.id === editingId
                ? { ...cat, name: editName.trim(), color: editColor, icon: editIcon }
                : cat
        )
        onCategoriesChange(updated)
        setEditingId(null)
    }

    const handleDelete = (id: string) => {
        const category = categories.find(c => c.id === id)
        if (category?.isDefault) {
            alert('기본 카테고리는 삭제할 수 없습니다.')
            return
        }
        const updated = categories.filter(cat => cat.id !== id)
        onCategoriesChange(updated)
    }

    const handleAddCategory = () => {
        if (!newName.trim()) return

        const newCategory: Category = {
            id: `custom_${Date.now()}`,
            name: newName.trim(),
            color: newColor,
            icon: newIcon,
            isDefault: false
        }

        onCategoriesChange([...categories, newCategory])
        setNewName('')
        setNewColor(AVAILABLE_COLORS[0])
        setNewIcon('Tag')
        setIsAdding(false)
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* Backdrop */}
            <div
                className="absolute inset-0 bg-black/20 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 max-h-[80vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                    <h2 className="text-xl font-semibold text-gray-900">카테고리 관리</h2>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto max-h-[60vh]">
                    <div className="space-y-3">
                        {categories.map(category => {
                            const IconComponent = getIconComponent(category.icon)
                            const isEditing = editingId === category.id

                            if (isEditing) {
                                return (
                                    <div key={category.id} className="p-4 bg-gray-50 rounded-xl space-y-4">
                                        {/* Name input */}
                                        <input
                                            type="text"
                                            value={editName}
                                            onChange={(e) => setEditName(e.target.value)}
                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                                            placeholder="카테고리 이름"
                                            autoFocus
                                        />

                                        {/* Color picker */}
                                        <div>
                                            <p className="text-xs text-gray-500 mb-2">색상</p>
                                            <div className="flex flex-wrap gap-2">
                                                {AVAILABLE_COLORS.map(color => (
                                                    <button
                                                        key={color}
                                                        onClick={() => setEditColor(color)}
                                                        className={`w-6 h-6 rounded-full transition-transform ${
                                                            editColor === color ? 'ring-2 ring-offset-2 ring-gray-900 scale-110' : ''
                                                        }`}
                                                        style={{ backgroundColor: color }}
                                                    />
                                                ))}
                                            </div>
                                        </div>

                                        {/* Icon picker */}
                                        <div>
                                            <p className="text-xs text-gray-500 mb-2">아이콘</p>
                                            <div className="flex flex-wrap gap-2">
                                                {AVAILABLE_ICONS.map(({ name, icon: Icon }) => (
                                                    <button
                                                        key={name}
                                                        onClick={() => setEditIcon(name)}
                                                        className={`p-2 rounded-lg transition-colors ${
                                                            editIcon === name
                                                                ? 'bg-gray-900 text-white'
                                                                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                        }`}
                                                    >
                                                        <Icon className="w-4 h-4" />
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex justify-end space-x-2">
                                            <button
                                                onClick={() => setEditingId(null)}
                                                className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
                                            >
                                                취소
                                            </button>
                                            <button
                                                onClick={handleSaveEdit}
                                                className="px-3 py-1.5 text-sm bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center space-x-1"
                                            >
                                                <Check className="w-4 h-4" />
                                                <span>저장</span>
                                            </button>
                                        </div>
                                    </div>
                                )
                            }

                            return (
                                <div
                                    key={category.id}
                                    className="flex items-center justify-between p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors group"
                                >
                                    <div className="flex items-center space-x-3">
                                        <div
                                            className="w-8 h-8 rounded-lg flex items-center justify-center"
                                            style={{ backgroundColor: `${category.color}20` }}
                                        >
                                            <IconComponent
                                                className="w-4 h-4"
                                                style={{ color: category.color }}
                                            />
                                        </div>
                                        <span className="font-medium text-gray-900">{category.name}</span>
                                        {category.isDefault && (
                                            <span className="text-xs text-gray-400 px-2 py-0.5 bg-gray-200 rounded">기본</span>
                                        )}
                                    </div>

                                    <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => handleStartEdit(category)}
                                            className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-white rounded-lg transition-colors"
                                        >
                                            <Edit2 className="w-4 h-4" />
                                        </button>
                                        {!category.isDefault && (
                                            <button
                                                onClick={() => handleDelete(category.id)}
                                                className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-white rounded-lg transition-colors"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )
                        })}

                        {/* Add new category form */}
                        {isAdding ? (
                            <div className="p-4 border-2 border-dashed border-gray-200 rounded-xl space-y-4">
                                <input
                                    type="text"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-900"
                                    placeholder="새 카테고리 이름"
                                    autoFocus
                                />

                                <div>
                                    <p className="text-xs text-gray-500 mb-2">색상</p>
                                    <div className="flex flex-wrap gap-2">
                                        {AVAILABLE_COLORS.map(color => (
                                            <button
                                                key={color}
                                                onClick={() => setNewColor(color)}
                                                className={`w-6 h-6 rounded-full transition-transform ${
                                                    newColor === color ? 'ring-2 ring-offset-2 ring-gray-900 scale-110' : ''
                                                }`}
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <p className="text-xs text-gray-500 mb-2">아이콘</p>
                                    <div className="flex flex-wrap gap-2">
                                        {AVAILABLE_ICONS.map(({ name, icon: Icon }) => (
                                            <button
                                                key={name}
                                                onClick={() => setNewIcon(name)}
                                                className={`p-2 rounded-lg transition-colors ${
                                                    newIcon === name
                                                        ? 'bg-gray-900 text-white'
                                                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                                                }`}
                                            >
                                                <Icon className="w-4 h-4" />
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex justify-end space-x-2">
                                    <button
                                        onClick={() => {
                                            setIsAdding(false)
                                            setNewName('')
                                        }}
                                        className="px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-200 rounded-lg transition-colors"
                                    >
                                        취소
                                    </button>
                                    <button
                                        onClick={handleAddCategory}
                                        disabled={!newName.trim()}
                                        className="px-3 py-1.5 text-sm bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center space-x-1 disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        <Plus className="w-4 h-4" />
                                        <span>추가</span>
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                onClick={() => setIsAdding(true)}
                                className="w-full p-4 border-2 border-dashed border-gray-200 rounded-xl text-gray-400 hover:text-gray-600 hover:border-gray-300 transition-colors flex items-center justify-center space-x-2"
                            >
                                <Plus className="w-5 h-5" />
                                <span>새 카테고리 추가</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="p-6 border-t border-gray-100 bg-gray-50">
                    <button
                        onClick={onClose}
                        className="w-full py-2.5 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors font-medium"
                    >
                        완료
                    </button>
                </div>
            </div>
        </div>
    )
}
