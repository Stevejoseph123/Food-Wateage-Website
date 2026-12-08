import { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  description?: string;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  colorClass?: string;
}

export default function KPICard({ title, value, icon, description, trend, colorClass = 'border-slate-100 bg-white' }: KPICardProps) {
  return (
    <div className={`p-6 rounded-2xl border shadow-sm flex flex-col justify-between transition-all hover:shadow-md hover:scale-[1.01] ${colorClass}`}>
      <div className="flex items-start justify-between">
        <div>
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</span>
          <h3 className="text-3xl font-display font-bold text-slate-800 mt-2 tracking-tight">{value}</h3>
        </div>
        <div className="p-3 bg-emerald-50 rounded-xl text-emerald-600">
          {icon}
        </div>
      </div>
      
      {(description || trend) && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-50">
          {description && <span className="text-xs text-slate-500 font-medium">{description}</span>}
          {trend && (
            <span className={`text-xs font-bold font-mono px-2 py-0.5 rounded-full ${
              trend.isPositive ? 'text-emerald-700 bg-emerald-50' : 'text-rose-700 bg-rose-50'
            }`}>
              {trend.isPositive ? '↑' : '↓'} {trend.value}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
