import React, { useState, useRef } from 'react';
import {
    Upload, File, X, CheckCircle2, AlertTriangle, Search,
    FileText, Loader2, ChevronRight, Info, ShieldCheck, Lock
} from 'lucide-react';
import { uploadDPR } from '../services/api';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const downloadAnalysisPDF = (result) => {
    const doc = new jsPDF();
    const quality = result?.quality_analysis;
    const risk = result?.risk_analysis;
    doc.setFontSize(18);
    doc.text('DPR Analysis Result', 14, 20);
    doc.setFontSize(11);
    doc.text(`File: ${result.filename}`, 14, 30);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 38);
    autoTable(doc, {
        startY: 46,
        head: [['Metric', 'Value']],
        body: [
            ['Quality Score', `${quality?.overall_score}/100`],
            ['Grade', quality?.grade || '-'],
            ['Risk Level', risk?.overall_risk_level || '-'],
            ['Risk Score', risk?.average_risk_score || '-'],
            ['Completeness', `${quality?.completeness?.completeness_score}%`],
            ['Missing Sections', (quality?.completeness?.missing_sections || []).join(', ') || 'None'],
            ['Blockchain Hash', result.blockchain_hash || '-'],
        ],
        headStyles: { fillColor: [59, 130, 246] },
    });
    doc.save(`${result.filename}_analysis.pdf`);
};

const UploadDPR = () => {
    const [file, setFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [status, setStatus] = useState('idle'); // idle | uploading | analyzed | error
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');
    const fileInputRef = useRef(null);

    const handleDragOver = (e) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = () => setIsDragging(false);

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const f = e.dataTransfer.files[0];
        if (f) handleFileSelect(f);
    };

    const handleFileSelect = (f) => {
        setFile(f);
        setStatus('idle');
        setUploadProgress(0);
        setResult(null);
        setErrorMsg('');
    };

    const handleUpload = async () => {
        if (!file) return;
        setStatus('uploading');
        setUploadProgress(0);
        try {
            const data = await uploadDPR(file, (pct) => setUploadProgress(pct));
            setResult(data);
            setStatus('analyzed');
        } catch (err) {
            setErrorMsg(err?.response?.data?.detail || err?.message || 'Failed to parse document. Please try again.');
            setStatus('error');
        }
    };

    const quality = result?.quality_analysis;
    const risk = result?.risk_analysis;

    return (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="text-center space-y-2">
                <h1 className="text-3xl font-bold tracking-tight">Upload DPR for Analysis</h1>
                <p className="text-muted-foreground">Upload your Detailed Project Report (PDF/DOCX/TXT) for AI-powered quality assessment and risk prediction.</p>
            </div>

            <div
                className="bg-card rounded-2xl border-2 border-dashed border-border p-12 transition-all overflow-hidden relative"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                style={{ borderColor: isDragging ? 'var(--primary)' : undefined }}
            >
                {status === 'idle' && (
                    <div className="flex flex-col items-center justify-center text-center space-y-4">
                        <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary mb-2">
                            <Upload size={32} />
                        </div>
                        {file ? (
                            <div className="space-y-4 w-full max-w-sm">
                                <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-xl border border-border">
                                    <FileText className="text-primary" />
                                    <div className="flex-1 text-left overflow-hidden">
                                        <p className="text-sm font-semibold truncate">{file.name}</p>
                                        <p className="text-xs text-muted-foreground">{(file.size / (1024 * 1024)).toFixed(2)} MB</p>
                                    </div>
                                    <button onClick={() => setFile(null)} className="p-1 hover:bg-muted rounded-full"><X size={16} /></button>
                                </div>
                                <button
                                    onClick={handleUpload}
                                    className="w-full bg-primary text-white py-3 rounded-xl font-bold shadow-lg shadow-primary/20 hover:scale-[1.02] transition-transform flex items-center justify-center gap-2"
                                >
                                    Start Analysis <ChevronRight size={18} />
                                </button>
                            </div>
                        ) : (
                            <>
                                <div>
                                    <p className="text-lg font-bold">Drag and drop your file here</p>
                                    <p className="text-sm text-muted-foreground mt-1">Maximum file size: 25MB (PDF, DOCX, TXT)</p>
                                </div>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-6 py-2 bg-muted hover:bg-muted/80 rounded-lg text-sm font-bold transition-colors"
                                >
                                    Browse Files
                                </button>
                                <input
                                    type="file" ref={fileInputRef}
                                    onChange={(e) => handleFileSelect(e.target.files[0])}
                                    className="hidden" accept=".pdf,.docx,.txt"
                                />
                            </>
                        )}
                    </div>
                )}

                {status === 'uploading' && (
                    <div className="flex flex-col items-center justify-center space-y-6 py-8">
                        <div className="relative w-24 h-24">
                            <svg className="w-full h-full transform -rotate-90">
                                <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-muted" />
                                <circle cx="48" cy="48" r="40" stroke="currentColor" strokeWidth="8" fill="transparent"
                                    strokeDasharray={251.2}
                                    strokeDashoffset={251.2 - (251.2 * uploadProgress) / 100}
                                    className="text-primary transition-all duration-300"
                                />
                            </svg>
                            <div className="absolute inset-0 flex items-center justify-center">
                                <span className="text-xl font-bold">{Math.round(uploadProgress)}%</span>
                            </div>
                        </div>
                        <div className="text-center">
                            <div className="flex items-center gap-2 justify-center font-bold text-lg mb-1">
                                <Loader2 className="animate-spin text-primary" size={20} />
                                {uploadProgress < 100 ? 'Uploading Report...' : 'Processing with AI...'}
                            </div>
                            <p className="text-sm text-muted-foreground italic">Extracting text and running NLP analysis</p>
                        </div>
                    </div>
                )}

                {status === 'error' && (
                    <div className="flex flex-col items-center justify-center space-y-4 py-8">
                        <AlertTriangle size={48} className="text-red-500" />
                        <p className="font-bold text-red-500 text-lg">Analysis Failed</p>
                        <p className="text-sm text-muted-foreground">{errorMsg}</p>
                        <button onClick={() => setStatus('idle')} className="px-6 py-2 bg-muted rounded-xl font-bold">Try Again</button>
                    </div>
                )}

                {status === 'analyzed' && result && (
                    <div className="space-y-8 animate-in zoom-in duration-300">
                        <div className="flex flex-col md:flex-row gap-4">
                            <div className="flex-1 flex items-center gap-4 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                                <div className="w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white shadow-lg shrink-0">
                                    <CheckCircle2 size={24} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-emerald-600 dark:text-emerald-400">Analysis Complete!</h3>
                                    <p className="text-sm text-emerald-800/70 dark:text-emerald-400/70">
                                        {result.filename} — Overall score: {quality?.overall_score}/100
                                    </p>
                                </div>
                            </div>
                            <div className="flex-1 flex flex-col gap-4 p-4 bg-blue-500/10 border border-blue-500/20 rounded-2xl">
                                <div className="flex items-center gap-4">
                                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white shadow-lg shrink-0">
                                        <ShieldCheck size={24} />
                                    </div>
                                    <div className="overflow-hidden">
                                        <h3 className="text-sm font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">Blockchain Verified <Lock size={12} /></h3>
                                        <p className="text-xs text-blue-800/70 dark:text-blue-400/70 font-mono truncate bg-blue-500/10 px-2 py-1 rounded inline-block mt-1">
                                            Hash: {result.blockchain_hash}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-xs text-muted-foreground">
                                    Powered by <span className="font-semibold text-foreground">{result.analysis_source || 'AI'}</span>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="bg-muted/30 p-6 rounded-2xl border border-border text-center space-y-2">
                                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Quality Score</p>
                                <h4 className="text-4xl font-extrabold text-primary">{quality?.overall_score}</h4>
                                <div className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full inline-block">{quality?.grade}</div>
                            </div>
                            <div className="bg-muted/30 p-6 rounded-2xl border border-border text-center space-y-2">
                                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Risk Level</p>
                                <h4 className={`text-4xl font-extrabold ${risk?.overall_risk_level === 'High' ? 'text-red-500' : risk?.overall_risk_level === 'Medium' ? 'text-amber-500' : 'text-emerald-500'}`}>
                                    {risk?.overall_risk_level?.toUpperCase()}
                                </h4>
                                <div className="text-xs font-bold text-muted-foreground bg-muted px-2 py-1 rounded-full inline-block">Score: {risk?.average_risk_score}</div>
                            </div>
                            <div className="bg-muted/30 p-6 rounded-2xl border border-border text-center space-y-2">
                                <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Completeness</p>
                                <h4 className="text-4xl font-extrabold text-emerald-500">{quality?.completeness?.completeness_score}%</h4>
                                <div className="text-xs font-bold text-muted-foreground bg-muted px-2 py-1 rounded-full inline-block">
                                    {quality?.completeness?.missing_sections?.length === 0 ? 'Complete' : `${quality?.completeness?.missing_sections?.length} missing`}
                                </div>
                            </div>
                        </div>

                        {/* Anomalies */}
                        {risk?.anomalies_detected?.length > 0 && (
                            <div className="space-y-3">
                                <h4 className="font-bold flex items-center gap-2"><AlertTriangle size={18} className="text-amber-500" /> Detected Anomalies</h4>
                                <ul className="space-y-2">
                                    {risk.anomalies_detected.map((a, i) => (
                                        <li key={i} className="flex gap-3 items-start p-3 bg-card border border-border rounded-xl">
                                            <AlertTriangle className={a.severity === 'High' ? 'text-red-500' : 'text-amber-500'} size={16} />
                                            <div>
                                                <span className="text-xs font-bold uppercase">{a.type}</span>
                                                <p className="text-sm">{a.message}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Missing sections */}
                        {quality?.completeness?.missing_sections?.length > 0 && (
                            <div className="space-y-2">
                                <h4 className="font-bold flex items-center gap-2"><Info size={18} className="text-blue-500" /> Missing Sections</h4>
                                <div className="flex flex-wrap gap-2">
                                    {quality.completeness.missing_sections.map((s, i) => (
                                        <span key={i} className="px-3 py-1 bg-red-500/10 text-red-500 text-xs font-bold rounded-full border border-red-500/20 capitalize">{s}</span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="flex gap-4">
                            <button onClick={() => { setStatus('idle'); setFile(null); setResult(null); }}
                                className="flex-1 py-3 px-6 bg-muted hover:bg-muted/80 rounded-xl font-bold transition-all">
                                Upload New
                            </button>
                            <button onClick={() => downloadAnalysisPDF(result)}
                                className="flex-1 py-3 px-6 bg-primary text-white hover:bg-primary/90 rounded-xl font-bold transition-all flex items-center justify-center gap-2">
                                Download PDF Report
                            </button>
                        </div>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-card p-8 rounded-2xl border border-border space-y-4">
                    <h3 className="text-xl font-bold">Guidelines</h3>
                    <ul className="space-y-4">
                        {[
                            'Ensure the document contains a clear Executive Summary and Financial Plan.',
                            'PDF is the preferred format for faster processing of diagrams and tables.',
                            'Multi-file archives (ZIP) are not supported. Please upload individual project reports.',
                        ].map((text, i) => (
                            <li key={i} className="flex gap-3">
                                <div className="w-6 h-6 bg-primary/10 rounded-full flex items-center justify-center text-primary text-xs font-bold shrink-0 mt-0.5">{i + 1}</div>
                                <p className="text-sm text-muted-foreground">{text}</p>
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="bg-primary/5 p-8 rounded-2xl border border-primary/20 space-y-4 relative overflow-hidden">
                    <div className="absolute -top-10 -right-10 w-40 h-40 bg-primary/10 rounded-full blur-3xl"></div>
                    <h3 className="text-xl font-bold flex items-center gap-2"><Info className="text-primary" /> Why AI Analysis?</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                        Our AI engine uses NLP models to automatically identify missing regulatory clauses,
                        calculate financial viability markers, and cross-reference technical specs with current industry standards.
                    </p>
                </div>
            </div>
        </div>
    );
};

export default UploadDPR;
