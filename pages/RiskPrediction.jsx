import React, { useState } from 'react';
import {
    ShieldAlert, TrendingUp, AlertTriangle, Zap, Globe, Coins,
    ChevronRight, Info, SlidersHorizontal, Lightbulb
} from 'lucide-react';
import {
    Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ResponsiveContainer, Tooltip
} from 'recharts';
import { simulateRisk, getXAI } from '../services/api';

const BASE_RISKS = [
    { name: 'Financial Risk', icon: <Coins className="text-emerald-500" />, baseScore: 15, details: 'Strong project funding and realistic ROI projections.' },
    { name: 'Technical Risk', icon: <Zap className="text-amber-500" />, baseScore: 45, details: 'Complex engineering requirements in Phase 2 may lead to delays.' },
    { name: 'Market Risk', icon: <TrendingUp className="text-blue-500" />, baseScore: 22, details: 'High demand in the target region ensures steady revenue.' },
    { name: 'Environmental Risk', icon: <Globe className="text-red-500" />, baseScore: 78, details: 'Project site is near a protected wetlands area; permits are pending.' },
];

const RiskPrediction = () => {
    const [budgetSim, setBudgetSim] = useState(0);
    const [timelineSim, setTimelineSim] = useState(0);
    const [simResult, setSimResult] = useState(null);
    const [xaiData, setXaiData] = useState(null);
    const [xaiExpanded, setXaiExpanded] = useState(null);
    const [loadingXai, setLoadingXai] = useState(false);

    const getSimulatedRisk = () =>
        BASE_RISKS.map(comp => {
            let score = comp.baseScore;
            if (comp.name === 'Financial Risk') score += budgetSim * 0.5;
            if (comp.name === 'Technical Risk') score += timelineSim * 0.3 + budgetSim * 0.2;
            if (comp.name === 'Environmental Risk') score += timelineSim * 0.1;
            score = Math.max(0, Math.min(100, score));
            const level = score < 30 ? 'Low' : score < 60 ? 'Medium' : 'High';
            return { ...comp, score: Math.round(score), level };
        });

    const riskComponents = getSimulatedRisk();
    const avgRisk = riskComponents.reduce((s, c) => s + c.score, 0) / riskComponents.length;
    const overallLevel = avgRisk < 30 ? 'LOW' : avgRisk < 60 ? 'MEDIUM' : 'HIGH';

    const dynamicRadarData = [
        { subject: 'Financial', A: Math.max(0, 100 - riskComponents[0].score) },
        { subject: 'Technical', A: Math.max(0, 100 - riskComponents[1].score) },
        { subject: 'Market', A: Math.max(0, 100 - riskComponents[2].score) },
        { subject: 'Environmental', A: Math.max(0, 100 - riskComponents[3].score) },
        { subject: 'Legal', A: 50 },
        { subject: 'Timeline', A: Math.max(0, 100 - (30 + timelineSim)) },
    ];

    const handleSimulate = async () => {
        try {
            const data = await simulateRisk(budgetSim, timelineSim, Math.round(avgRisk));
            setSimResult(data.simulation_result);
        } catch (e) {
            console.error('Simulate error', e);
        }
    };

    const handleXai = async (comp) => {
        if (xaiExpanded === comp.name) { setXaiExpanded(null); return; }
        setXaiExpanded(comp.name);
        setLoadingXai(true);
        try {
            const data = await getXAI('risk', comp.level);
            setXaiData(data.xai_data);
        } catch {
            setXaiData({ explanation_text: 'Could not load XAI explanation.', contributing_factors: [] });
        } finally {
            setLoadingXai(false);
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">AI Risk Prediction Model</h1>
                    <p className="text-muted-foreground mt-1">Multi-dimensional risk assessment with live simulation.</p>
                </div>
                <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${overallLevel === 'LOW' ? 'bg-emerald-500/10 border-emerald-500/20' : overallLevel === 'MEDIUM' ? 'bg-amber-500/10 border-amber-500/20' : 'bg-red-500/10 border-red-500/20'}`}>
                    <ShieldAlert className={overallLevel === 'LOW' ? 'text-emerald-500' : overallLevel === 'MEDIUM' ? 'text-amber-500' : 'text-red-500'} size={20} />
                    <span className={`font-bold uppercase tracking-wider ${overallLevel === 'LOW' ? 'text-emerald-600 dark:text-emerald-400' : overallLevel === 'MEDIUM' ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>
                        Overall Risk: {overallLevel}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-card p-8 rounded-2xl border border-border shadow-sm flex flex-col items-center">
                    <h3 className="text-lg font-bold mb-6 self-start">Risk Distribution Radar</h3>
                    <div className="h-[400px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={dynamicRadarData}>
                                <PolarGrid stroke="#e2e8f0" />
                                <PolarAngleAxis dataKey="subject" tick={{ fontSize: 12, fontWeight: 'bold' }} />
                                <PolarRadiusAxis angle={30} domain={[0, 100]} axisLine={false} tick={false} />
                                <Radar name="Stability" dataKey="A" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.4} />
                                <Tooltip />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                    <p className="text-xs text-muted-foreground mt-4 text-center max-w-md">
                        Higher area = higher stability (lower risk) in that component.
                    </p>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-bold">Category Breakdown</h3>
                    {riskComponents.map((comp, i) => (
                        <div key={i} className="p-4 rounded-xl border border-border bg-card transition-all">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <div className="p-2 bg-muted rounded-lg">{comp.icon}</div>
                                    <span className="font-bold text-sm">{comp.name}</span>
                                </div>
                                <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${comp.level === 'Low' ? 'bg-emerald-500/10 text-emerald-500' : comp.level === 'Medium' ? 'bg-amber-500/10 text-amber-500' : 'bg-red-500/10 text-red-500'}`}>
                                    {comp.level}
                                </span>
                            </div>
                            <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                <div className={`h-full rounded-full transition-all duration-700 ${comp.level === 'Low' ? 'bg-emerald-500' : comp.level === 'Medium' ? 'bg-amber-500' : 'bg-red-500'}`}
                                    style={{ width: `${comp.score}%` }} />
                            </div>
                            <div className="flex items-center justify-between mt-2">
                                <p className="text-[11px] text-muted-foreground pr-2">{comp.details}</p>
                                <button className="p-1.5 hover:bg-muted rounded-full text-primary transition-colors shrink-0"
                                    onClick={() => handleXai(comp)}>
                                    <Lightbulb size={16} className={xaiExpanded === comp.name ? 'fill-primary' : ''} />
                                </button>
                            </div>
                            {xaiExpanded === comp.name && (
                                <div className="mt-3 p-3 bg-primary/10 border border-primary/20 rounded-lg text-xs leading-relaxed flex gap-2 animate-in slide-in-from-top-2">
                                    <Info size={16} className="text-primary shrink-0 mt-0.5" />
                                    <div>
                                        <span className="font-bold text-primary mb-1 block">Explainable AI (XAI) Insight</span>
                                        {loadingXai ? 'Loading...' : xaiData?.explanation_text}
                                        {!loadingXai && xaiData?.contributing_factors?.length > 0 && (
                                            <ul className="mt-2 space-y-1">
                                                {xaiData.contributing_factors.map((f, j) => (
                                                    <li key={j} className="flex gap-1 items-start"><span className="text-primary">•</span> {f}</li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>

            {/* Simulator */}
            <div className="bg-card p-8 rounded-2xl border border-border shadow-md">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-3 bg-primary/10 rounded-xl"><SlidersHorizontal className="text-primary" size={24} /></div>
                    <div>
                        <h3 className="text-xl font-bold">AI Risk Simulator</h3>
                        <p className="text-sm text-muted-foreground">Adjust parameters and simulate risk impact via backend.</p>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-bold flex items-center gap-2"><Coins size={16} className="text-emerald-500" /> Budget Modification</label>
                            <span className={`text-sm font-bold ${budgetSim < 0 ? 'text-emerald-500' : budgetSim > 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
                                {budgetSim > 0 ? `+${budgetSim}% Overrun` : budgetSim < 0 ? `${budgetSim}% Savings` : 'Baseline'}
                            </span>
                        </div>
                        <input type="range" min="-50" max="50" value={budgetSim}
                            onChange={(e) => setBudgetSim(parseInt(e.target.value))}
                            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>-50% Savings</span><span>Baseline 0</span><span>+50% Overrun</span>
                        </div>
                    </div>
                    <div className="space-y-4">
                        <div className="flex justify-between items-center">
                            <label className="text-sm font-bold flex items-center gap-2"><Globe size={16} className="text-blue-500" /> Timeline Shift</label>
                            <span className={`text-sm font-bold ${timelineSim < 0 ? 'text-emerald-500' : timelineSim > 0 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                                {timelineSim > 0 ? `+${timelineSim} Weeks Delay` : timelineSim < 0 ? `${timelineSim} Weeks Early` : 'On Schedule'}
                            </span>
                        </div>
                        <input type="range" min="-24" max="24" value={timelineSim}
                            onChange={(e) => setTimelineSim(parseInt(e.target.value))}
                            className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
                        <div className="flex justify-between text-xs text-muted-foreground">
                            <span>-24 Weeks</span><span>Baseline 0</span><span>+24 Weeks Delay</span>
                        </div>
                    </div>
                </div>
                <button onClick={handleSimulate}
                    className="mt-6 px-8 py-3 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20 hover:bg-primary/90 transition-all flex items-center gap-2">
                    Run Simulation <ChevronRight size={18} />
                </button>

                {simResult && (
                    <div className="mt-6 p-5 bg-muted/30 rounded-2xl border border-border animate-in fade-in">
                        <h4 className="font-bold mb-3">Simulation Result</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
                            <div>
                                <p className="text-xs text-muted-foreground">Original Risk</p>
                                <p className="text-2xl font-black">{simResult.original_risk}%</p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">New Estimated Risk</p>
                                <p className={`text-2xl font-black ${simResult.new_estimated_risk > 60 ? 'text-red-500' : simResult.new_estimated_risk > 30 ? 'text-amber-500' : 'text-emerald-500'}`}>
                                    {simResult.new_estimated_risk}%
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">Impact</p>
                                <p className={`text-lg font-black ${simResult.impact === 'Critical' ? 'text-red-500' : simResult.impact === 'Moderate' ? 'text-amber-500' : 'text-emerald-500'}`}>
                                    {simResult.impact}
                                </p>
                            </div>
                            <div className="col-span-2 md:col-span-1 text-left md:text-center">
                                <p className="text-xs text-muted-foreground">Recommendation</p>
                                <p className="text-xs font-medium mt-1">{simResult.recommendation}</p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default RiskPrediction;
