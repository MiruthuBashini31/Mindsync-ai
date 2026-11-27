import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, ArrowRight, Download, MoreVertical, RefreshCw } from 'lucide-react';
import {
    PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
    LineChart, Line, XAxis, YAxis, CartesianGrid, BarChart, Bar
} from 'recharts';
import { sectorRiskData, recentReports as mockReports, qualityTrendData as mockTrend } from '../utils/mockData';
import { useToast } from '../context/ToastContext';
import { getReports } from '../services/api';
import { useNavigate } from 'react-router-dom';

const exportDashboardCSV = (stats, reports) => {
    const rows = [
        'Metric,Value',
        ...stats.map(s => `"${s.label}",${s.value}`),
        '', 'ID,Project Name,Score,Risk,Date',
        ...reports.map(r => `${r.id},"${r.name}",${r.score}%,${r.risk},${r.date}`),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'dashboard_report.csv';
    a.click();
};

const StatCard = ({ label, value, trend, trendUp }) => (
    <div className="bg-card p-6 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow">
        <p className="text-sm text-muted-foreground font-medium">{label}</p>
        <div className="flex items-end justify-between mt-2">
            <h3 className="text-2xl font-bold">{value}</h3>
            <div className={`flex items-center text-xs font-bold px-2 py-1 rounded-full ${trendUp ? 'bg-emerald-500/10 text-emerald-500' : 'bg-red-500/10 text-red-500'}`}>
                {trendUp ? <TrendingUp size={14} className="mr-1" /> : <TrendingDown size={14} className="mr-1" />}
                {trend}
            </div>
        </div>
    </div>
);

const Dashboard = () => {
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);

    const fetchReports = () => {
        setLoading(true);
        getReports()
            .then(data => setReports(data || []))
            .catch(() => {})
            .finally(() => setLoading(false));
    };

    useEffect(() => { fetchReports(); }, []);

    // --- Single source of truth: only use DB data if scores are valid ---
    const hasValidReports = reports.length > 0 && reports.some(r => parseFloat(r.overall_score) > 0);

    // --- Stats ---
    const totalReports = reports.length;
    const highRisk = reports.filter(r => r.overall_risk_level === 'High').length;
    const mediumRisk = reports.filter(r => r.overall_risk_level === 'Medium').length;
    const lowRisk = reports.filter(r => r.overall_risk_level === 'Low').length;
    const avgScore = hasValidReports
        ? (reports.reduce((s, r) => s + parseFloat(r.overall_score || 0), 0) / totalReports).toFixed(1)
        : 0;
    const avgRisk = hasValidReports
        ? (reports.reduce((s, r) => s + parseFloat(r.average_risk_score || 0), 0) / totalReports).toFixed(1)
        : 0;

    const liveStats = [
        { label: 'Total DPRs Analyzed', value: totalReports || '0', trend: totalReports > 0 ? `${totalReports} uploaded` : 'No data yet', trendUp: true },
        { label: 'High Risk Projects', value: highRisk || '0', trend: highRisk > 0 ? 'Needs attention' : 'All clear', trendUp: highRisk === 0 },
        { label: 'Avg Quality Score', value: hasValidReports ? `${avgScore}/100` : '—', trend: avgScore > 70 ? 'Good quality' : avgScore > 0 ? 'Needs work' : 'No data', trendUp: avgScore > 70 },
        { label: 'Avg Risk Score', value: hasValidReports ? `${avgRisk}/100` : '—', trend: avgRisk < 40 ? 'Low risk' : avgRisk < 70 ? 'Moderate' : 'High risk', trendUp: avgRisk < 40 },
    ];

    // --- Pie chart ---
    const pieData = hasValidReports && (lowRisk + mediumRisk + highRisk) > 0
        ? [
            { name: 'Low Risk', value: lowRisk, color: '#10b981' },
            { name: 'Medium Risk', value: mediumRisk, color: '#f59e0b' },
            { name: 'High Risk', value: highRisk, color: '#ef4444' },
          ].filter(d => d.value > 0)
        : [
            { name: 'Low Risk', value: 45, color: '#10b981' },
            { name: 'Medium Risk', value: 35, color: '#f59e0b' },
            { name: 'High Risk', value: 20, color: '#ef4444' },
          ];

    // --- Quality trend line ---
    const qualityTrendData = hasValidReports
        ? [...reports]
            .sort((a, b) => new Date(a.uploaded_at) - new Date(b.uploaded_at))
            .slice(-7)
            .map(r => ({
                month: new Date(r.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
                score: Math.round(parseFloat(r.overall_score || 0)),
            }))
        : mockTrend;

    // --- Recent reports table ---
    const recentRows = hasValidReports
        ? [...reports]
            .sort((a, b) => new Date(b.uploaded_at) - new Date(a.uploaded_at))
            .slice(0, 5)
            .map(r => ({
                id: `DPR-${r.id}`,
                name: r.filename,
                score: Math.round(parseFloat(r.overall_score || 0)),
                risk: r.overall_risk_level || 'Unknown',
                grade: r.grade || '—',
                source: r.analysis_source || 'AI',
                date: new Date(r.uploaded_at).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
            }))
        : mockReports;

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Executive Dashboard</h1>
                    <p className="text-muted-foreground mt-1">
                        {hasValidReports
                            ? `Showing live data from ${totalReports} analyzed report${totalReports > 1 ? 's' : ''}.`
                            : 'Showing sample data — upload a DPR to see live analytics.'}
                    </p>
                </div>
                <div className="flex gap-3">
                    <button onClick={fetchReports}
                        className="flex items-center gap-2 px-4 py-2 bg-muted hover:bg-muted/80 rounded-lg text-sm font-semibold transition-colors">
                        <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
                    </button>
                    <button onClick={() => { exportDashboardCSV(liveStats, recentRows); showToast('Dashboard CSV exported!', 'success'); }}
                        className="flex items-center gap-2 px-4 py-2 bg-primary text-white hover:bg-primary/90 rounded-lg text-sm font-semibold transition-colors shadow-lg shadow-primary/20">
                        <Download size={18} /> Export Data
                    </button>
                </div>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {liveStats.map((stat, i) => <StatCard key={i} {...stat} />)}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Risk Pie */}
                <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="text-lg font-bold">Overall Risk Distribution</h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {hasValidReports ? `Based on ${totalReports} real reports` : 'Sample data'}
                            </p>
                        </div>
                        <MoreVertical size={18} className="text-muted-foreground" />
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" labelLine={false}
                                    outerRadius={100} innerRadius={60} paddingAngle={5} dataKey="value">
                                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                                </Pie>
                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                <Legend iconType="circle" />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Quality Trend */}
                <div className="bg-card p-6 rounded-2xl border border-border shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                        <div>
                            <h3 className="text-lg font-bold">DPR Quality Score Trend</h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {hasValidReports ? `Last ${qualityTrendData.length} uploads` : 'Sample data'}
                            </p>
                        </div>
                        <MoreVertical size={18} className="text-muted-foreground" />
                    </div>
                    <div className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={qualityTrendData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dx={-10} domain={[0, 100]} />
                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                                <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={4}
                                    dot={{ r: 6, fill: '#3b82f6', strokeWidth: 0 }} activeDot={{ r: 8, strokeWidth: 0 }} />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Sector Risk */}
                <div className="bg-card p-6 rounded-2xl border border-border shadow-sm lg:col-span-2">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-bold">Sector-wise Risk Analysis</h3>
                        <MoreVertical size={18} className="text-muted-foreground" />
                    </div>
                    <div className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={sectorRiskData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                                <XAxis dataKey="sector" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dy={10} />
                                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12 }} dx={-10} />
                                <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} cursor={{ fill: 'transparent' }} />
                                <Legend iconType="circle" />
                                <Bar dataKey="low" name="Low Risk" stackId="a" fill="#10b981" barSize={40} />
                                <Bar dataKey="medium" name="Medium Risk" stackId="a" fill="#f59e0b" />
                                <Bar dataKey="high" name="High Risk" stackId="a" fill="#ef4444" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Recent Reports Table */}
            <div className="bg-card rounded-2xl border border-border shadow-sm overflow-hidden">
                <div className="p-6 border-b border-border flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold">Recent Uploaded Reports</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            {hasValidReports
                                ? `Showing latest ${recentRows.length} of ${totalReports} real report${totalReports > 1 ? 's' : ''}`
                                : 'Showing sample data — upload a DPR to see your results'}
                        </p>
                    </div>
                    <button onClick={() => navigate('/reports')}
                        className="text-primary text-sm font-semibold flex items-center gap-1 hover:underline">
                        View all <ArrowRight size={16} />
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-muted/50 text-muted-foreground text-xs font-bold uppercase tracking-wider">
                            <tr>
                                <th className="px-6 py-4">Project Name</th>
                                <th className="px-6 py-4">Quality Score</th>
                                <th className="px-6 py-4">Grade</th>
                                <th className="px-6 py-4">Risk Level</th>
                                <th className="px-6 py-4">Analysis</th>
                                <th className="px-6 py-4">Date</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {loading ? (
                                <tr>
                                    <td colSpan="6" className="px-6 py-10 text-center">
                                        <div className="flex items-center justify-center gap-2 text-muted-foreground text-sm">
                                            <RefreshCw size={16} className="animate-spin" /> Loading...
                                        </div>
                                    </td>
                                </tr>
                            ) : recentRows.map((report) => (
                                <tr key={report.id} className="hover:bg-muted/30 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="font-semibold text-sm">{report.name}</div>
                                        <div className="text-xs text-muted-foreground">{report.id}</div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                                                <div className={`h-full rounded-full ${report.score > 80 ? 'bg-emerald-500' : report.score > 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                                                    style={{ width: `${report.score}%` }} />
                                            </div>
                                            <span className="text-sm font-bold">{report.score}%</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-2 py-0.5 rounded-md text-xs font-black ${
                                            report.grade === 'A+' || report.grade === 'A' ? 'bg-emerald-500/10 text-emerald-600' :
                                            report.grade === 'B+' || report.grade === 'B' ? 'bg-amber-500/10 text-amber-600' :
                                            'bg-red-500/10 text-red-600'}`}>
                                            {report.grade}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                                            report.risk === 'Low' ? 'bg-emerald-500/10 text-emerald-500' :
                                            report.risk === 'Medium' ? 'bg-amber-500/10 text-amber-500' :
                                            'bg-red-500/10 text-red-500'}`}>
                                            {report.risk}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-md">
                                            {report.source}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-muted-foreground">{report.date}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
