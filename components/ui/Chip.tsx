"use client"

import { X } from "lucide-react"
import { ReactNode } from "react"

interface ChipProps {
    label: string
    onRemove?: () => void
    icon?: ReactNode
    className?: string
}

export function Chip({ label, onRemove, icon, className = "" }: ChipProps) {
    return (
        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground transition-colors hover:bg-secondary/80 ${className}`}>
            {icon && <span className="opacity-70">{icon}</span>}
            <span>{label}</span>
            {onRemove && (
                <button
                    onClick={(e) => {
                        e.stopPropagation()
                        onRemove()
                    }}
                    className="ml-1 hover:bg-black/10 rounded-full p-0.5 transition-colors"
                >
                    <X size={12} />
                </button>
            )}
        </div>
    )
}
