import React, { useState } from 'react';
import {
    CheckCircle2,
    AlertCircle,
    XCircle,
    ChevronDown,
    ChevronUp,
    Lightbulb,
    FileText,
    MessageSquare,
    BarChart3,
    ArrowUpRight,
    Info,
    Smile
} from 'lucide-react';
// eslint-disable-next-line no-unused-vars
import { motion, AnimatePresence } from 'framer-motion';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { useToast } from '../context/ToastContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const downloadAssessmentPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Quality Assessment Report', 14, 20);
    doc.setFontSize(11);
    doc.text('Project: Smart City Phase 1', 14, 30);
    doc.text(`Overall Grade: B+  |  Completeness: 82%`, 14, 38);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 46);
    autoTable(doc, {
        startY: 54,
        head: [['Section', 'Score', 'Status', 'Comments']],
        body: sections.map(s => [s.title, `${s.score}/100`, s.status, s.comments]),
        columnStyles: { 3: { cellWidth: 70 } },
        styles: { fontSize: 9, cellPadding: 3 },
        headStyles: { fillColor: [59, 130, 246] },
    });
    let sy = doc.lastAutoTable.finalY + 10;
    doc.setFontSize(13);
    doc.text('Suggestions for Improvement', 14, sy);
    sy += 8;
    sections.forEach(s => {
        s.suggestions.forEach(sug => {
            doc.setFontSize(9);
            const lines = doc.splitTextToSize(`• [${s.title}] ${sug}`, 180);
            doc.text(lines, 14, sy);
            sy += lines.length * 5 + 2;
            if (sy > 270) { doc.addPage(); sy = 20; }
        });
    });
    doc.save('quality_assessment_report.pdf');
};

const sections = [
    {
        id: 1,
        title: 'Executive Summary',
        score: 95,
        status: 'Excellent',
        comments: 'Very well articulated. Covers all key project goals and financial highlights.',
        suggestions: ['Include a brief mention of Phase 2 timeline for more context.'],
        color: 'emerald'
    },
    {
        id: 2,
        title: 'Financial Plan',
        score: 88,
        status: 'Good',
        comments: 'Projections are realistic. Debt-equity ratio is within healthy limits.',
        suggestions: ['Provide more detail on the contingency fund allocation.', 'Clarify the tax assumptions for international components.'],
        color: 'emerald'
    },
    {
        id: 3,
        title: 'Technical Feasibility',
        score: 72,
        status: 'Satisfactory',
        comments: 'Engineering specs are sound, but equipment procurement list is incomplete.',
        suggestions: ['Specify the vendor vetting process.', 'Include a more detailed topographical survey analysis.'],
        color: 'amber'
    },
    {
        id: 4,
        title: 'Market Analysis',
        score: 65,
        status: 'Needs Improvement',
        comments: 'Competitor analysis is outdated by 6 months. Target demographic data is broad.',
        suggestions: ['Integrate recent 2024 market trend reports.', 'Perform a more granular SWOT analysis for the specific region.'],
        color: 'amber'
    },
    {
        id: 5,
        title: 'Environmental Impact',
        score: 45,
        status: 'Critical',
        comments: 'Major sections missing on water waste management and local biodiversity impact.',
        suggestions: ['Mandatory: Add a dedicated chapter on environmental mitigation strategies.', 'Consult a local ecologist for the wetlands border analysis.'],
        color: 'red'
    },
    {
        id: 6,
        title: 'Implementation Timeline',
        score: 91,
        status: 'Excellent',
        comments: 'Gantt chart is logical. Milestone dependencies are clearly mapped.',
        suggestions: ['None. Excellent work.'],
        color: 'emerald'
    }
];

const sentimentData = [
    { name: 'Neutral / Objective', value: 65, color: '#3b82f6' },
    { name: 'Overconfident', value: 20, color: '#f59e0b' },
    { name: 'Uncertain', value: 15, color: '#ef4444' },
];

const QualityAssessment = () => {
    const [expandedSection, setExpandedSection] = useState(null);
    const { showToast } = useToast();

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Quality Assessment Breakdown</h1>
                    <p className="text-muted-foreground mt-1">Section-by-section qualitative analysis of **Smart City Phase 1**.</p>
                </div>
                <div className="bg-card p-4 rounded-2xl border border-border shadow-sm flex items-center gap-4">
                    <div className="text-right">
                        <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Overall Grade</p>
                        <p className="text-2xl font-black text-primary">B+</p>
                    </div>
                    <div className="h-10 w-px bg-border"></div>
                    <div>
                        <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Completeness</p>
                        <p className="text-2xl font-black text-emerald-500">82%</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
                {/* Main Sections List */}
                <div className="xl:col-span-3 space-y-4">
                    {sections.map((section) => (
                        <div
                            key={section.id}
                            className={`bg-card rounded-2xl border border-border overflow-hidden transition-all duration-300 ${expandedSection === section.id ? 'ring-2 ring-primary/20 shadow-lg' : 'hover:shadow-md'
                                }`}
                        >
                            <div
                                className="p-6 flex items-center justify-between cursor-pointer"
                                onClick={() => setExpandedSection(expandedSection === section.id ? null : section.id)}
                            >
                                <div className="flex items-center gap-4 flex-1">
                                    <div className={`p-3 rounded-xl bg-${section.color}-500/10 text-${section.color}-600`}>
                                        <FileText size={24} />
                                    </div>
                                    <div>
                                        <h3 className="font-bold text-lg">{section.title}</h3>
                                        <div className="flex items-center gap-2 mt-1">
                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-${section.color}-500/10 text-${section.color}-600`}>
                                                {section.status}
                                            </span>
                                            <span className="text-xs text-muted-foreground">• Score: {section.score}/100</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6">
                                    <div className="hidden sm:block w-32 h-2 bg-muted rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${section.score}%` }}
                                            transition={{ duration: 1, ease: "easeOut" }}
                                            className={`h-full bg-${section.color}-500 rounded-full`}
                                        />
                                    </div>
                                    <div className="p-2 hover:bg-muted rounded-full transition-colors">
                                        {expandedSection === section.id ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                                    </div>
                                </div>
                            </div>

                            <AnimatePresence>
                                {expandedSection === section.id && (
                                    <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: "auto", opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <div className="px-6 pb-6 pt-2 border-t border-border space-y-6">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                                <div className="space-y-2">
                                                    <h4 className="flex items-center gap-2 text-sm font-bold text-muted-foreground uppercase tracking-wider">
                                                        <MessageSquare size={16} /> AI Observations
                                                    </h4>
                                                    <p className="text-sm leading-relaxed text-card-foreground p-4 bg-muted/30 rounded-xl border border-border/50 italic">
                                                        "{section.comments}"
                                                    </p>
                                                </div>
                                                <div className="space-y-2">
                                                    <h4 className="flex items-center gap-2 text-sm font-bold text-muted-foreground uppercase tracking-wider">
                                                        <Lightbulb size={16} /> Suggestions for Improvement
                                                    </h4>
                                                    <ul className="space-y-2">
                                                        {section.suggestions.map((suggestion, idx) => (
                                                            <li key={idx} className="flex gap-2 items-start text-sm">
                                                                <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                                                                <span>{suggestion}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            </div>
                                            <div className="flex justify-end">
                                                <button onClick={() => showToast('Opening referenced paragraphs in document viewer...', 'info')} className="flex items-center gap-2 text-xs font-bold text-primary hover:underline">
                                                    View referenced paragraphs <ArrowUpRight size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    ))}
                </div>

                {/* Sidebar Insights */}
                <div className="space-y-6">
                    <div className="bg-primary p-6 rounded-2xl text-white space-y-4 shadow-xl shadow-primary/20 relative overflow-hidden">
                        <div className="absolute -top-10 -right-10 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                        <h3 className="text-xl font-bold flex items-center gap-2">
                            <Info size={24} /> Summary
                        </h3>
                        <p className="text-sm text-blue-100 leading-relaxed">
                            The report is strong on **Technical** and **Implementation** aspects but lacks critical documentation for **Environmental Compliance**.
                        </p>
                        <div className="pt-2">
                            <div className="flex justify-between text-xs font-bold mb-1">
                                <span>Risk Mitigation Status</span>
                                <span>40% Done</span>
                            </div>
                            <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden">
                                <div className="h-full bg-white rounded-full w-[40%]"></div>
                            </div>
                        </div>
                    </div>

                    <div className="bg-card p-6 rounded-2xl border border-border shadow-sm space-y-4">
                        <h3 className="font-bold flex items-center gap-2">
                            <BarChart3 size={20} className="text-primary" /> Sector Benchmarks
                        </h3>
                        <div className="space-y-4">
                            {[
                                { label: 'Avg Quality Score', value: '78%', status: 'Above' },
                                { label: 'Avg Risk Index', value: '4.2/10', status: 'Stable' },
                                { label: 'Compliance Level', value: '96%', status: 'Target' }
                            ].map((item, i) => (
                                <div key={i} className="flex justify-between items-center border-b border-border pb-3 last:border-0 last:pb-0">
                                    <div>
                                        <p className="text-xs text-muted-foreground">{item.label}</p>
                                        <p className="text-sm font-bold">{item.value}</p>
                                    </div>
                                    <span className="text-[10px] font-bold px-2 py-0.5 bg-muted rounded-md">{item.status}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Sentiment Analysis Visualizer */}
                    <div className="bg-card p-6 rounded-2xl border border-border shadow-sm space-y-4">
                        <h3 className="font-bold flex items-center gap-2">
                            <Smile size={20} className="text-amber-500" /> Sentiment & Tone Analysis
                        </h3>
                        <p className="text-xs text-muted-foreground">NLP analysis of document language to detect hidden risks via tone.</p>
                        <div className="h-[200px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={sentimentData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={5} dataKey="value">
                                        {sentimentData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <div className="space-y-2">
                            {sentimentData.map((s, i) => (
                                <div key={i} className="flex justify-between items-center text-xs">
                                    <span className="flex items-center gap-2"><div style={{backgroundColor: s.color}} className="w-2 h-2 rounded-full"></div>{s.name}</span>
                                    <span className="font-bold">{s.value}%</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <button onClick={() => { downloadAssessmentPDF(); showToast('Assessment PDF downloaded!', 'success'); }} className="w-full py-4 bg-slate-900 dark:bg-slate-800 text-white rounded-2xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 dark:hover:bg-slate-700 transition-all shadow-lg">
                        Download Assessment PDF
                    </button>
                </div>
            </div>
        </div>
    );
};

export default QualityAssessment;
