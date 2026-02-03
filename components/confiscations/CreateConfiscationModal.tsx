"use client"

import { useState, useEffect } from "react"
import { useTranslation } from "@/lib/i18n"
import { createConfiscation } from "@/app/actions/confiscations"
import { getDrugTypes } from "@/app/actions/confiscations" // Ensure this is imported correctly
import { searchDraftReports } from "@/app/actions/reports_search"
import { Save, Scale, FileText, X } from "lucide-react"
import { Modal } from "@/components/ui/Modal"

interface CreateConfiscationModalProps {
    isOpen: boolean
    onClose: () => void
    onSuccess: () => void
}

export function CreateConfiscationModal({ isOpen, onClose, onSuccess }: CreateConfiscationModalProps) {
    const { dict } = useTranslation()
    const [loading, setLoading] = useState(false)

    const [formData, setFormData] = useState({
        citizenName: "",
        drugType: "Marihuana",
        quantity: "",
        unit: "g",
        notes: ""
    })

    const [drugTypes, setDrugTypes] = useState<any[]>([])

    // Check if we have a report search result
    const [reportSearch, setReportSearch] = useState("")
    const [foundReports, setFoundReports] = useState<any[]>([])
    const [selectedReport, setSelectedReport] = useState<any>(null)
    const [searchingReports, setSearchingReports] = useState(false)

    useEffect(() => {
        if (isOpen) {
            getDrugTypes().then(types => {
                // If types are strings, wrap them or usage needs adjustment. 
                // getDrugTypes returns string[] based on previous step.
                // The select below expects string values.
                setDrugTypes(types)
                // Reset form on open
                setFormData({
                    citizenName: "",
                    drugType: types.length > 0 ? types[0] : "Marihuana",
                    quantity: "",
                    unit: "g",
                    notes: ""
                })
                setSelectedReport(null)
                setReportSearch("")
            })
        }
    }, [isOpen])

    useEffect(() => {
        const timeout = setTimeout(async () => {
            if (reportSearch.length >= 2) {
                setSearchingReports(true)
                try {
                    const results = await searchDraftReports(reportSearch)
                    setFoundReports(results)
                } catch (e) {
                    console.error(e)
                }
                setSearchingReports(false)
            } else {
                setFoundReports([])
            }
        }, 500)
        return () => clearTimeout(timeout)
    }, [reportSearch])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        if (!formData.quantity || parseFloat(formData.quantity) <= 0) {
            alert("Valid quantity required")
            setLoading(false)
            return
        }

        let quantityInGrams = parseFloat(formData.quantity)
        if (formData.unit === "kg") quantityInGrams *= 1000

        const res = await createConfiscation({
            citizenName: formData.citizenName,
            drugType: formData.drugType,
            quantity: quantityInGrams,
            unit: 'g', // Backend expects explicit unit or handles conversion? The action takes quantity (in grams) and 'unit' ignoring it or as metadata.
            notes: formData.notes,
            reportId: selectedReport?.id
        })

        if (res.success) {
            onSuccess()
            onClose()
        } else {
            alert("Error creating confiscation log")
        }
        setLoading(false)
    }

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={dict.confiscations.create_header}
            size="3xl"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-12 gap-3">
                    {/* Citizen Info - Span 4 */}
                    <div className="col-span-12 md:col-span-4 space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-widest text-primary/70 px-1">
                            {dict.confiscations.form.citizen_label}
                        </label>
                        <input
                            type="text"
                            value={formData.citizenName}
                            onChange={e => setFormData({ ...formData, citizenName: e.target.value })}
                            placeholder={dict.confiscations.form.citizen_placeholder}
                            className="w-full bg-background border border-border rounded p-2 text-xs focus:outline-none focus:border-primary/50 transition-colors"
                        />
                    </div>

                    {/* Drug Type - Span 4 */}
                    <div className="col-span-12 md:col-span-4 space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-widest text-primary/70 px-1">
                            {dict.confiscations.form.drug_label}
                        </label>
                        <div className="relative">
                            <select
                                value={formData.drugType}
                                onChange={e => setFormData({ ...formData, drugType: e.target.value })}
                                className="w-full bg-background border border-border rounded p-2 text-xs appearance-none focus:outline-none focus:border-primary/50 transition-colors pr-8 truncate"
                            >
                                {drugTypes.length > 0 ? (
                                    drugTypes.map(drug => (
                                        <option key={drug} value={drug}>{drug}</option>
                                    ))
                                ) : (
                                    Object.keys(dict.confiscations.types || {}).map(key => (
                                        <option key={key} value={key.toUpperCase()}>
                                            {(dict.confiscations.types as any)[key]}
                                        </option>
                                    ))
                                )}
                            </select>
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                                <Scale size={12} />
                            </div>
                        </div>
                    </div>

                    {/* Quantity - Span 4 */}
                    <div className="col-span-12 md:col-span-4 space-y-1">
                        <label className="text-[9px] font-black uppercase tracking-widest text-primary/70 px-1">
                            {dict.confiscations.form.qty_label}
                        </label>
                        <div className="flex gap-1">
                            <input
                                type="number"
                                step="0.01"
                                value={formData.quantity}
                                onChange={e => setFormData({ ...formData, quantity: e.target.value })}
                                className="w-full bg-background border border-border rounded p-2 text-xs focus:outline-none focus:border-primary/50 transition-colors font-mono min-w-0"
                                placeholder="0.00"
                                required
                            />
                            <select
                                value={formData.unit}
                                onChange={e => setFormData({ ...formData, unit: e.target.value })}
                                className="w-16 flex-shrink-0 bg-background border border-border rounded p-2 text-xs focus:outline-none focus:border-primary/50 transition-colors font-mono font-bold"
                            >
                                <option value="g">g</option>
                                <option value="kg">kg</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Notes */}
                <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase tracking-widest text-primary/70 px-1">
                        {dict.confiscations.form.notes_label}
                    </label>
                    <textarea
                        value={formData.notes}
                        onChange={e => setFormData({ ...formData, notes: e.target.value })}
                        className="w-full bg-background border border-border rounded p-2 text-xs focus:outline-none focus:border-primary/50 transition-colors min-h-[60px]"
                        placeholder="..."
                    />
                </div>

                {/* Report Linking (Optional) */}
                <div className="space-y-1 border-t border-border/50 pt-3">
                    <label className="text-[9px] font-black uppercase tracking-widest text-primary/70 px-1 flex items-center gap-2">
                        <FileText size={12} />
                        {dict.confiscations.form.assign_report_label}
                    </label>

                    {selectedReport ? (
                        <div className="bg-primary/10 border border-primary/20 p-2 rounded flex items-center justify-between">
                            <div>
                                <div className="text-[10px] font-black uppercase tracking-widest text-primary">
                                    {selectedReport.reportNumber || "NO NUMBER"}
                                </div>
                                <div className="text-[9px] font-bold text-foreground/80">
                                    {selectedReport.title}
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedReport(null)}
                                className="p-1 hover:bg-destructive/10 hover:text-destructive rounded text-muted-foreground transition-colors"
                            >
                                <X size={14} />
                            </button>
                        </div>
                    ) : (
                        <div className="relative">
                            <input
                                type="text"
                                value={reportSearch}
                                onChange={e => setReportSearch(e.target.value)}
                                placeholder={dict.confiscations.form.search_report_placeholder}
                                className="w-full bg-background border border-border rounded p-2 text-xs focus:outline-none focus:border-primary/50 transition-colors pl-8"
                            />
                            <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-muted-foreground">
                                <FileText size={12} />
                            </div>

                            {/* Results Dropdown */}
                            {foundReports.length > 0 && (
                                <div className="absolute z-10 top-full left-0 right-0 mt-1 bg-card border border-border rounded-md shadow-lg max-h-32 overflow-y-auto">
                                    {foundReports.map(report => (
                                        <button
                                            key={report.id}
                                            type="button"
                                            onClick={() => {
                                                setSelectedReport(report)
                                                setReportSearch("")
                                                setFoundReports([])
                                            }}
                                            className="w-full text-left p-2 hover:bg-muted/50 transition-colors border-b border-border/50 last:border-0"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-[9px] font-black uppercase tracking-widest text-primary">
                                                    {report.reportNumber || "DRAFT"}
                                                </span>
                                                <span className="text-[8px] text-muted-foreground">
                                                    {new Date(report.createdAt).toLocaleDateString()}
                                                </span>
                                            </div>
                                            <div className="text-[10px] font-bold truncate">
                                                {report.title}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-3 py-1.5 rounded text-[9px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                        {dict.confiscations.form.cancel}
                    </button>
                    <button
                        type="submit"
                        disabled={loading}
                        className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-primary-foreground px-4 py-1.5 rounded-md text-[9px] font-black uppercase tracking-widest transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
                    >
                        {loading ? "SAVING..." : (
                            <>
                                <Save size={12} />
                                {dict.confiscations.form.submit}
                            </>
                        )}
                    </button>
                </div>
            </form>
        </Modal>
    )
}
