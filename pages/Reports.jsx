import React, { useState } from 'react';
import {
    Search,
    Filter,
    Download,
    Eye,
    MoreVertical,
    ChevronLeft,
    ChevronRight,
    ArrowUpDown,
    FileText,
    Calendar,
    Building2,
    Volume2,
    Play,
    Pause,
    SkipBack,
    SkipForward,
    X
} from 'lucide-react';
import { recentReports as initialReports } from '../utils/mockData';
import { useToast } from '../context/ToastContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const downloadReportPDF = (report) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('DPR Analysis Report', 14, 20);
    doc.setFontSize(12);
    doc.text(`Project: ${report.name}`, 14, 32);
    doc.text(`ID: ${report.id}`, 14, 40);
    doc.text(`Sector: ${report.sector}`, 14, 48);
    doc.text(`Quality Score: ${report.score}%`, 14, 56);
    doc.text(`Risk Level: ${report.risk}`, 14, 64);
    doc.text(`Analysis Date: ${report.date}`, 14, 72);
    autoTable(doc, {
        startY: 82,
        head: [['Field', 'Value']],
        body: [
            ['Project Name', report.name],
            ['Project ID', report.id],
            ['Sector', report.sector],
            ['Quality Score', `${report.score}%`],
            ['Risk Level', report.risk],
            ['Analysis Date', report.date],
        ],
    });
    doc.save(`${report.id}_report.pdf`);
};

const bulkExportPDF = (reports) => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('DPR Bulk Export Report', 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 28);
    autoTable(doc, {
        startY: 36,
        head: [['ID', 'Project Name', 'Sector', 'Quality Score', 'Risk Level', 'Date']],
        body: reports.map(r => [r.id, r.name, r.sector, `${r.score}%`, r.risk, r.date]),
    });
    doc.save('bulk_export_reports.pdf');
};

const Reports = () => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRisk, setFilterRisk] = useState('All');
    const [filterSector, setFilterSector] = useState('All');
    const [playingAudio, setPlayingAudio] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const waveformHeights = [30, 45, 20, 55, 25, 40, 60, 35, 50, 22, 48, 30, 55, 28, 45, 38, 42, 50, 26, 36, 58, 32, 40, 22, 60, 34, 47, 29, 54, 31];
    const { showToast } = useToast();

    const sectors = ['All', 'Infra', 'Energy', 'Tech', 'Health', 'Finance'];
    const risks = ['All', 'Low', 'Medium', 'High'];

    const filteredReports = initialReports.filter(report => {
        const matchesSearch = report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            report.id.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRisk = filterRisk === 'All' || report.risk === filterRisk;
        const matchesSector = filterSector === 'All' || report.sector === filterSector;
        return matchesSearch && matchesRisk && matchesSector;
    });

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Project Report Archive</h1>
                    <p className="text-muted-foreground mt-1">Manage and access all previously analyzed Detailed Project Reports.</p>
                </div>
                <button onClick={() => { bulkExportPDF(filteredReports); showToast('Bulk PDF exported!', 'success'); }} className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
                    <Download size={18} /> Bulk Export
                </button>
            </div>

            {/* Filters & Search */}
            <div className="bg-card p-6 rounded-2xl border border-border shadow-sm space-y-4">
                <div className="flex flex-col lg:flex-row gap-4">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                        <input
                            type="text"
                            placeholder="Search by project name or ID..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-muted/50 border border-input rounded-xl py-2.5 pl-10 pr-4 focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm font-medium"
                        />
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                                <Building2 size={14} /> Sector
                            </span>
                            <select
                                className="bg-muted px-3 py-2 rounded-lg text-sm font-semibold focus:outline-none border border-transparent"
                                value={filterSector}
                                onChange={(e) => setFilterSector(e.target.value)}
                            >
                                {sectors.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </div>
                        <div className="flex items-center gap-2 border-l border-border pl-3">
                            <span className="text-xs font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                                <Filter size={14} /> Risk Level
                            </span>
                            <select
                                className="bg-muted px-3 py-2 rounded-lg text-sm font-semibold focus:outline-none border border-transparent"
                                value={filterRisk}
                                onChange={(e) => setFilterRisk(e.target.value)}
                            >
                                {risks.map(r => <option key={r} value={r}>{r}</option>)}
                            </select>
                        </div>
                        <div className="flex items-center gap-2 border-l border-border pl-3">
                            <span className="text-xs font-bold text-muted-foreground flex items-center gap-1 uppercase tracking-wider">
                                <Calendar size={14} /> Date
                            </span>
                            <button onClick={() => showToast('Date range picker is not available yet.', 'info')} className="bg-muted px-4 py-2 rounded-lg text-sm font-semibold hover:bg-muted/80">
                                Range Selection
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-muted/50 text-muted-foreground text-[11px] font-bold uppercase tracking-widest border-b border-border">
                            <tr>
                                <th className="px-6 py-5">
                                    <div className="flex items-center gap-1 cursor-pointer hover:text-foreground transition-colors uppercase">
                                        Project Info <ArrowUpDown size={12} />
                                    </div>
                                </th>
                                <th className="px-6 py-5">Sector</th>
                                <th className="px-6 py-5">Quality Score</th>
                                <th className="px-6 py-5">Risk Level</th>
                                <th className="px-6 py-5">Analysis Date</th>
                                <th className="px-6 py-5 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {filteredReports.map((report) => (
                                <tr key={report.id} className="hover:bg-muted/20 transition-colors group">
                                    <td className="px-6 py-5">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all">
                                                <FileText size={20} />
                                            </div>
                                            <div>
                                                <div className="font-bold text-sm text-card-foreground">{report.name}</div>
                                                <div className="text-[11px] text-muted-foreground font-medium uppercase tracking-tighter mt-0.5">{report.id}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5">
                                        <span className="inline-flex items-center gap-1 text-sm font-semibold">
                                            {report.sector}
                                        </span>
                                    </td>
                                    <td className="px-6 py-5">
                                        <div className="flex items-center gap-3">
                                            <div className="flex-1 w-20 h-1.5 bg-muted rounded-full">
                                                <div
                                                    className={`h-full rounded-full ${report.score > 80 ? 'bg-emerald-500' : report.score > 60 ? 'bg-amber-500' : 'bg-red-500'
                                                        }`}
                                                    style={{ width: `${report.score}%` }}
                                                />
                                            </div>
                                            <span className="text-sm font-bold">{report.score}%</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-5">
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${report.risk === 'Low' ? 'bg-emerald-500/10 text-emerald-500' :
                                                report.risk === 'Medium' ? 'bg-amber-500/10 text-amber-500' :
                                                    'bg-red-500/10 text-red-500'
                                            }`}>
                                            {report.risk}
                                        </span>
                                    </td>
                                    <td className="px-6 py-5 text-sm font-medium text-muted-foreground">
                                        {report.date}
                                    </td>
                                    <td className="px-6 py-5 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button 
                                                onClick={() => { setPlayingAudio(report.name); setIsPlaying(true); }}
                                                className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition-colors text-muted-foreground relative group" 
                                                title="Listen to Review"
                                            >
                                                <Volume2 size={18} />
                                                <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-black text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap hidden md:block z-10">AI Voice Review</span>
                                            </button>
                                            <button onClick={() => showToast(`Opening ${report.name} in document viewer`, 'info')} className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition-colors text-muted-foreground" title="View Report">
                                                <Eye size={18} />
                                            </button>
                                            <button onClick={() => { downloadReportPDF(report); showToast(`Downloading ${report.name}.pdf`, 'success'); }} className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition-colors text-muted-foreground" title="Download PDF">
                                                <Download size={18} />
                                            </button>
                                            <button onClick={() => showToast('More actions opened', 'info')} className="p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground">
                                                <MoreVertical size={18} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredReports.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="px-6 py-20 text-center">
                                        <div className="flex flex-col items-center gap-3 text-muted-foreground">
                                            <Search size={40} className="opacity-20" />
                                            <p className="font-bold text-lg">No reports found matching your criteria</p>
                                            <button onClick={() => { setSearchTerm(''); setFilterRisk('All'); setFilterSector('All'); }} className="text-primary text-sm font-bold hover:underline">
                                                Clear all filters
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                <div className="px-6 py-5 border-t border-border bg-muted/20 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
                        Showing <span className="text-foreground">{filteredReports.length}</span> of <span className="text-foreground">{initialReports.length}</span> results
                    </p>
                    <div className="flex items-center gap-2">
                        <button className="p-2 border border-border rounded-lg bg-card text-muted-foreground disabled:opacity-50 hover:bg-muted transition-all" disabled>
                            <ChevronLeft size={18} />
                        </button>
                        <div className="flex items-center gap-1">
                            <button className="w-9 h-9 flex items-center justify-center rounded-lg bg-primary text-white text-sm font-bold">1</button>
                            <button className="w-9 h-9 flex items-center justify-center rounded-lg bg-card border border-border text-sm font-bold hover:bg-muted transition-all">2</button>
                            <button className="w-9 h-9 flex items-center justify-center rounded-lg bg-card border border-border text-sm font-bold hover:bg-muted transition-all">3</button>
                        </div>
                        <button className="p-2 border border-border rounded-lg bg-card text-muted-foreground hover:bg-muted transition-all">
                            <ChevronRight size={18} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Audio Player Mockup */}
            {playingAudio && (
                <div className="fixed bottom-0 left-0 lg:left-64 right-0 bg-card border-t border-border shadow-[0_-10px_40px_-5px_rgba(0,0,0,0.2)] z-40 p-4 px-6 md:px-12 flex flex-col md:flex-row items-center justify-between gap-4 animate-in slide-in-from-bottom-10">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary relative">
                            <Volume2 size={24} />
                            {isPlaying && <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full animate-ping"></span>}
                        </div>
                        <div>
                            <p className="font-bold text-sm">AI Executive Summary</p>
                            <p className="text-xs text-muted-foreground">Playing: {playingAudio}</p>
                        </div>
                    </div>
                    
                    <div className="flex-1 max-w-xl w-full flex items-center gap-4">
                        <button className="text-muted-foreground hover:text-primary transition-colors"><SkipBack size={20}/></button>
                        <button 
                            onClick={() => setIsPlaying(!isPlaying)}
                            className="w-12 h-12 bg-primary text-white rounded-full flex items-center justify-center hover:scale-105 transition-transform"
                        >
                            {isPlaying ? <Pause size={20}/> : <Play size={20} className="ml-1"/>}
                        </button>
                        <button className="text-muted-foreground hover:text-primary transition-colors"><SkipForward size={20}/></button>
                        
                        <div className="flex-1 flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">01:24</span>
                            <div className="flex-1 h-8 flex items-center gap-[2px]">
                                {/* Generating fake waveform bars */}
                                {waveformHeights.map((height, i) => (
                                    <div 
                                        key={i} 
                                        className="flex-1 bg-primary rounded-full transition-all duration-300"
                                        style={{ 
                                            height: isPlaying ? `${height}%` : '20%',
                                            opacity: i < 12 ? 1 : 0.3
                                        }}
                                    ></div>
                                ))}
                            </div>
                            <span className="text-xs text-muted-foreground">03:45</span>
                        </div>
                    </div>
                    
                    <div>
                        <button onClick={() => setPlayingAudio(null)} className="p-2 hover:bg-muted rounded-full">
                            <X size={18} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Reports;
