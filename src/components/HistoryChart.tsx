import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { DailyRecord } from '../types';
import { Calendar, HelpCircle } from 'lucide-react';

interface HistoryChartProps {
  records: DailyRecord[];
  todayRecord: DailyRecord;
}

export const HistoryChart: React.FC<HistoryChartProps> = ({ records, todayRecord }) => {
  // Select and sort the last 7 active days of logs (chronological: oldest to newest)
  const chartData = useMemo(() => {
    const prevRecords = records.filter(r => r.date !== todayRecord.date);
    const combined = [...prevRecords, todayRecord];
    
    // Sort descending by date to take the 7 most recent entries, then reverse to chronological order
    return combined
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7)
      .reverse()
      .map(r => {
        // Format date string for nicer axis labels (e.g. "Jul 18")
        const dateObj = new Date(r.date + 'T00:00:00');
        const formattedDate = dateObj.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        });
        return {
          ...r,
          formattedDate,
        };
      });
  }, [records, todayRecord]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
      className="bg-zinc-900/50 rounded-3xl border border-zinc-800 p-6 shadow-xl backdrop-blur-md"
    >
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6">
        <div>
          <h3 className="font-display text-xl font-bold text-zinc-100 tracking-tight flex items-center">
            <Calendar className="w-5 h-5 mr-2 text-blue-400" />
            7-Day Lead Volume Activity
          </h3>
          <p className="text-sm text-zinc-400 mt-0.5">
            Comparison of Call counts against Generated Quotes and Closed Sales.
          </p>
        </div>

        <div className="flex space-x-4 mt-3 sm:mt-0 text-xs text-zinc-400 font-medium font-mono">
          <div className="flex items-center">
            <span className="w-2.5 h-2.5 rounded bg-blue-500 mr-1.5" />
            Calls
          </div>
          <div className="flex items-center">
            <span className="w-2.5 h-2.5 rounded bg-pink-500 mr-1.5" />
            Quotes
          </div>
          <div className="flex items-center">
            <span className="w-2.5 h-2.5 rounded bg-purple-500 mr-1.5" />
            Sold
          </div>
        </div>
      </div>

      <div className="h-72 w-full">
        {chartData.length === 1 && chartData[0].calls === 0 && chartData[0].quotes === 0 && chartData[0].sold === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 bg-zinc-950/50 rounded-2xl border border-dashed border-zinc-800">
            <HelpCircle className="w-10 h-10 text-zinc-600 mb-2 animate-pulse" />
            <span className="font-display font-semibold text-zinc-300">No Call Data Tracked Yet</span>
            <p className="text-xs text-zinc-500 mt-1 max-w-xs">
              Increase the counters above to see real-time performance analytics render on your timeline chart.
            </p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              barGap={4}
            >
              <defs>
                <linearGradient id="callsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.9} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.3} />
                </linearGradient>
                <linearGradient id="quotesGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ec4899" stopOpacity={0.9} />
                  <stop offset="95%" stopColor="#db2777" stopOpacity={0.3} />
                </linearGradient>
                <linearGradient id="soldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a855f7" stopOpacity={0.9} />
                  <stop offset="95%" stopColor="#7c3aed" stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#27272a" />
              <XAxis
                dataKey="formattedDate"
                tickLine={false}
                axisLine={false}
                stroke="#71717a"
                fontSize={11}
                fontWeight={500}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                stroke="#71717a"
                fontSize={11}
                fontWeight={500}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: '#27272a', opacity: 0.3 }}
                contentStyle={{
                  backgroundColor: '#18181b',
                  borderRadius: '16px',
                  border: '1px solid #27272a',
                  boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.5)',
                  fontFamily: 'Inter, sans-serif',
                  color: '#f4f4f5',
                }}
              />
              <Bar
                name="Calls"
                dataKey="calls"
                fill="url(#callsGrad)"
                radius={[4, 4, 0, 0]}
                maxBarSize={45}
              />
              <Bar
                name="Quotes"
                dataKey="quotes"
                fill="url(#quotesGrad)"
                radius={[4, 4, 0, 0]}
                maxBarSize={45}
              />
              <Bar
                name="Sold"
                dataKey="sold"
                fill="url(#soldGrad)"
                radius={[4, 4, 0, 0]}
                maxBarSize={45}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </motion.div>
  );
};
