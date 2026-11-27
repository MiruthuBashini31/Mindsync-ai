import React, { useState, useEffect } from 'react';
import {
    Lightbulb, TrendingUp, AlertTriangle, Target, BarChart2,
    ArrowUpRight, ShieldCheck, Zap, LayoutGrid, MapPin, Trophy, ThumbsUp, ThumbsDown
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    BarChart, Bar, Cell, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend
} from 'recharts';
import { getBenchmarking, getGeoRisk, postFeedback } from '../services/api';
import { useToast } from '../context/ToastContext';

const qualityTrend = [
    { month: 'Jan', score: 62 }, { month: 'Feb', score: 65 }, { month: 'Mar', score: 68 },
    { month: 'Apr', score: 75 }, { month: 'May', score: 82 }, { month: 'Jun', score: 85 },
];

const defectData = [
    { name: 'Financial Gaps', value: 45 }, { name: 'Env. Compliance', value: 38 },
    { name: 'Timeline Slippage', value: 32 }, { name: 'Legal Disclosures', value: 28 },
    { name: 'Technical Specs', value: 20 },
];

const INSIGHT_CARDS = [
    { icon: <Target className="text-blue-500" />, title: 'Predictive ROI', text: 'Avg ROI for High-Quality Infra projects projected at 14.5%.' },
    { icon: <ShieldCheck className="text-emerald-500" />, title: 'Risk Buffering', text: '35% of current reports lack adequate liquidity coverage.' },
    { icon: <BarChart2 className="text-purple-500" />, title: 'Sector Growth', text: 'Renewable energy DPRs are seeing a 40% YoY volume increase.' },
    { icon: <LayoutGrid className="text-orange-500" />, title: 'Data Density', text: 'Reports exceeding 500 pages show 20% more technical gaps.' },
];

const Insights = () => {
    const [feedbackState, setFeedbackState] = useState({});
    const [benchmarkData, setBenchmarkData] = useState([]);
    const [geoData, setGeoData] = useState([]);
    const [geoAlert, setGeoAlert] = useState('');
    const [loading, setLoading] = useState(true);
    const { showToast } = useToast();

    useEffect(() => {
        Promise.all([getBenchmarking(80), getGeoRisk('South')])
            .then(([bench, geo]) => {
                setBenchmarkData(bench.benchmarks);
                setGeoData(geo.geo_data);
                const alert = geo.geo_data.find(r => r.alert);
                if (alert) setGeoAlert(alert.alert);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    const handleFeedback = async (id, type) => {
        setFeedbackState(prev => ({ ...prev, [id]: type }));
        try {
            await postFeedback(`insight-${id}`, type);
            showToast('Feedback submitted successfully!', 'success');
        } catch (e) {
            console.error('Feedback error', e);
            showToast('Failed to submit feedback locally', 'error');
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">AI Strategic Insights</h1>
                    <p className="text-muted-foreground mt-1">Aggregated intelligence across all analyzed DPRs and sectors.</p>
                </div>
                <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-full border border-primary/20 flex items-center gap-1 w-fit">
                    <Zap size={14} /> AI Engine v2.4
                </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-gradient-to-br from-indigo-600 to-violet-700 p-8 rounded-2xl text-white shadow-xl shadow-indigo-500/20 relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl group-hover:bg-white/20 transition-all"></div>
                    <div className="relative space-y-4">
                        <div className="bg-white/20 w-12 h-12 rounded-xl flex items-center justify-center backdrop-blur-md border border-white/30">
                            <Lightbulb size={24} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold">Key Trend: Improving Compliance</h3>
                            <p className="text-indigo-100 mt-2 leading-relaxed">
                                Over the last quarter, average DPR quality scores have risen by 12.4%.
                                This correlates with the adoption of automated compliance checklists in the Energy sector.
                            </p>
                        </div>
                        <button 
                            onClick={() => showToast('Loading full analysis...', 'info')}
                            className="flex items-center gap-2 text-sm font-bold bg-white text-indigo-700 px-6 py-2.5 rounded-xl hover:bg-slate-50 transition-all shadow-lg"
                        >
                            Read Full Analysis <ArrowUpRight size={18} />
                        </button>
                    </div>
                </div>
                <div className="bg-card p-8 rounded-2xl border border-border shadow-sm flex flex-col justify-center gap-6">
                    <div>
                        <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1">Top Risk Sector</p>
                        <h4 className="text-3xl font-black text-red-500 uppercase">Urban Infra</h4>
                    </div>
                    <div className="space-y-2">
                        <p className="text-sm font-medium">Common Failure Point:</p>
                        <div className="flex items-center gap-2 text-amber-500 bg-amber-500/10 px-3 py-2 rounded-xl border border-amber-500/20">
                            <AlertTriangle size={18} />
                            <span className="text-xs font-bold">Land Acquisition Clarity</span>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
                    <h3 className="font-bold flex items-center gap-2 mb-8"><TrendingUp size={20} className="text-primary" /> Quality Improvement Trend</h3>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={qualityTrend}>
                                <defs>
                                    <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                <Area type="monotone" dataKey="score" stroke="#6366f1" fillOpacity={1} fill="url(#colorScore)" strokeWidth={3} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
                    <h3 className="font-bold flex items-center gap-2 mb-8"><ShieldCheck size={20} className="text-emerald-500" /> Common DPR Omissions</h3>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={defectData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 'bold' }} width={120} />
                                <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                                    {defectData.map((_, i) => <Cell key={i} fill={i < 2 ? '#f43f5e' : '#fbbf24'} />)}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Industry Benchmarking — live from backend */}
                <div className="bg-card p-6 rounded-2xl border border-border shadow-sm flex flex-col">
                    <h3 className="font-bold flex items-center gap-2 mb-2"><Trophy size={20} className="text-amber-500" /> Industry Benchmarking</h3>
                    <p className="text-xs text-muted-foreground mb-6">Live data from backend — current DPR vs industry averages.</p>
                    {loading ? (
                        <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">Loading...</div>
                    ) : (
                        <div className="h-[280px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="75%" data={benchmarkData}>
                                    <PolarGrid stroke="#e2e8f0" />
                                    <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fontWeight: 'bold' }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} axisLine={false} tick={false} />
                                    <Radar name="Current Project" dataKey="Project" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
                                    <Radar name="Industry Average" dataKey="IndustryAvg" stroke="#cbd5e1" fill="#cbd5e1" fillOpacity={0.3} />
                                    <Legend />
                                    <Tooltip />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    )}
                </div>

                {/* Geo Risk — live from backend */}
                <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
                    <h3 className="font-bold flex items-center gap-2 mb-6"><MapPin size={20} className="text-red-500" /> Geo-Based Risk Analysis</h3>
                    {loading ? (
                        <div className="flex items-center justify-center text-muted-foreground text-sm h-40">Loading...</div>
                    ) : (
                        <div className="space-y-4">
                            <p className="text-sm">Regional infrastructure challenges based on location data.</p>
                            <div className="space-y-3">
                                {geoData.map((item, i) => (
                                    <div key={i} className="flex flex-col gap-1">
                                        <div className="flex justify-between items-center text-sm font-bold">
                                            <span>{item.region} Region</span>
                                            <span className={item.impact === 'High' ? 'text-red-500' : item.impact === 'Medium' ? 'text-amber-500' : 'text-emerald-500'}>
                                                {item.score}% Risk
                                            </span>
                                        </div>
                                        <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                                            <div className={`h-full rounded-full ${item.impact === 'High' ? 'bg-red-500' : item.impact === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                                                style={{ width: `${item.score}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                            {geoAlert && (
                                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl mt-4">
                                    <p className="text-xs text-red-600 dark:text-red-400 font-bold">Alert: {geoAlert}</p>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {INSIGHT_CARDS.map((item, i) => (
                    <div key={i} className="bg-card p-6 rounded-2xl border border-border hover:border-primary/50 transition-colors shadow-sm flex flex-col justify-between group">
                        <div>
                            <div className="p-3 bg-muted rounded-xl w-fit mb-4">{item.icon}</div>
                            <h4 className="font-bold text-sm mb-2">{item.title}</h4>
                            <p className="text-xs text-muted-foreground leading-relaxed">{item.text}</p>
                        </div>
                        <div className="mt-6 pt-4 border-t border-border flex items-center justify-between opacity-50 group-hover:opacity-100 transition-opacity">
                            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">Helpful?</span>
                            <div className="flex gap-2">
                                <button onClick={() => handleFeedback(i, 'up')}
                                    className={`p-1.5 rounded-md transition-colors ${feedbackState[i] === 'up' ? 'bg-emerald-500/20 text-emerald-600' : 'hover:bg-muted text-muted-foreground'}`}>
                                    <ThumbsUp size={14} />
                                </button>
                                <button onClick={() => handleFeedback(i, 'down')}
                                    className={`p-1.5 rounded-md transition-colors ${feedbackState[i] === 'down' ? 'bg-red-500/20 text-red-600' : 'hover:bg-muted text-muted-foreground'}`}>
                                    <ThumbsDown size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Insights;
