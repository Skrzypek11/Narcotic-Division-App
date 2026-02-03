import { LucideIcon, Terminal } from "lucide-react"

interface PageHeaderProps {
    title: string
    description?: React.ReactNode
    children?: React.ReactNode
    icon?: LucideIcon
    breadcrumbs?: React.ReactNode
    variant?: 'default' | 'case-file'
}

export function PageHeader({
    title,
    description,
    children,
    icon: Icon = Terminal,
    breadcrumbs,
    variant = 'default'
}: PageHeaderProps) {
    return (
        <header className="page-header bg-card border border-border p-6 rounded-md shadow-xl backdrop-blur-md bg-opacity-95 relative overflow-hidden group">
            {/* Background Decorative Icon */}
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity hidden md:block pointer-events-none">
                <Icon size={120} className="text-primary rotate-12" />
            </div>

            <div className="relative z-10 flex flex-col gap-4 w-full">
                {/* Optional Breadcrumbs */}
                {breadcrumbs && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                        {breadcrumbs}
                    </div>
                )}

                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 w-full">
                    <div className="flex items-center gap-5 flex-1 min-w-0">
                        {/* Icon Box */}
                        <div className="shrink-0 w-14 h-14 bg-primary/20 rounded flex items-center justify-center text-primary border border-primary/30 shadow-inner group-hover:scale-105 transition-transform duration-300">
                            <Icon size={28} />
                        </div>

                        <div className="space-y-1 overflow-hidden">
                            <h1 className="page-title italic !leading-none text-2xl md:text-3xl font-black uppercase tracking-tighter text-foreground drop-shadow-sm truncate">
                                {title}
                            </h1>
                            {description && (
                                <div className="page-subtitle leading-none flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] font-black text-muted-foreground truncate">
                                    {description}
                                </div>
                            )}
                        </div>
                    </div>

                    {children && (
                        <div className="flex items-center gap-3 self-start md:self-center mt-2 md:mt-0 shrink-0 md:ml-auto">
                            {children}
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}
