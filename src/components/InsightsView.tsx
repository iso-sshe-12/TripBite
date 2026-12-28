import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, Leaf, SlidersHorizontal } from 'lucide-react';
import {
  calculateEcoSavedKg,
  ECO_ACTIONS,
  formatCarbonKg,
} from '../config/ecoConfig';
import { useLanguage } from '../i18n/LanguageContext';
import type { LogEntry, NutritionGoals, Trip } from '../services/storage/types';
import {
  exportLogsToCSV,
  formatBaht,
  formatNumber,
  formatShortThaiDate,
} from '../utils/formatters';

interface InsightsViewProps {
  trips: Trip[];
  logs: LogEntry[];
  activeTripId: string;
  goals: NutritionGoals;
  onUpdateGoals: (goals: NutritionGoals) => void;
}

export const InsightsView: React.FC<InsightsViewProps> = ({
  trips,
  logs,
  activeTripId,
  goals,
  onUpdateGoals,
}) => {
  const { lang, isEN } = useLanguage();
  const [selectedTripId, setSelectedTripId] = useState<string>(
    activeTripId || trips[0]?.trip_id || 'ALL'
  );
  const [editingGoals, setEditingGoals] = useState(false);
  const [calInput, setCalInput] = useState(String(goals.dailyCalories));
  const [proInput, setProInput] = useState(String(goals.dailyProtein));

  const activeTrip = trips.find((t) => t.trip_id === selectedTripId) || null;

  const scopedLogs = useMemo(() => {
    if (selectedTripId === 'ALL') return logs;
    return logs.filter((l) => l.trip_id === selectedTripId);
  }, [logs, selectedTripId]);

  const totalSpent = useMemo(
    () => scopedLogs.reduce((s, l) => s + (l.amount || 0), 0),
    [scopedLogs]
  );

  const totalBudget = useMemo(() => {
    if (activeTrip) return activeTrip.budget;
    return trips.reduce((s, t) => s + (t.budget || 0), 0);
  }, [activeTrip, trips]);

  const budgetPercent = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;
  const remaining = totalBudget - totalSpent;

  const budgetStatusLabel =
    budgetPercent > 100
      ? isEN
        ? 'Over budget'
        : 'เกินงบประมาณที่ตั้งไว้'
      : budgetPercent >= 80
      ? isEN
        ? 'Near budget limit'
        : 'ใกล้เต็มงบประมาณ'
      : isEN
      ? 'Within budget'
      : 'อยู่ในงบประมาณ';

  const categoryBreakdown = useMemo(() => {
    const totals = { Travel: 0, Food: 0, Expense: 0, Eco: 0 };
    scopedLogs.forEach((l) => {
      totals[l.category] = (totals[l.category] || 0) + (l.amount || 0);
    });
    const list = [
      {
        id: 'Food',
        label: isEN ? 'Food & Drinks' : 'อาหารและเครื่องดื่ม',
        amount: totals.Food,
        color: '#FF7A45',
      },
      {
        id: 'Travel',
        label: isEN ? 'Travel & Places' : 'เดินทางและสถานที่',
        amount: totals.Travel,
        color: '#0EA5E9',
      },
      {
        id: 'Expense',
        label: isEN ? 'Stays & Other Expenses' : 'ที่พักและค่าใช้จ่ายอื่น',
        amount: totals.Expense,
        color: '#10B981',
      },
    ];
    if (totals.Eco > 0) {
      list.push({
        id: 'Eco',
        label: isEN ? 'Eco Activities' : 'กิจกรรมเบาโลก',
        amount: totals.Eco,
        color: '#059669',
      });
    }
    return list;
  }, [scopedLogs, isEN]);

  // สรุปผลเบาโลก (กิจกรรมรักษ์โลก + คาร์บอนสะสม)
  const ecoStats = useMemo(() => {
    let totalActions = 0;
    let totalSavedKg = 0;
    let totalCarbonKg = 0;
    const habitCounts = new Map<string, number>();

    scopedLogs.forEach((l) => {
      totalCarbonKg += l.carbon_kg || 0;
      if (l.eco_actions && l.eco_actions.length > 0) {
        totalActions += l.eco_actions.length;
        totalSavedKg += calculateEcoSavedKg(l.eco_actions);
        l.eco_actions.forEach((id) => {
          habitCounts.set(id, (habitCounts.get(id) || 0) + 1);
        });
      }
    });

    const habits = ECO_ACTIONS.map((opt) => ({
      ...opt,
      count: habitCounts.get(opt.id) || 0,
    }))
      .filter((h) => h.count > 0)
      .sort((a, b) => b.count - a.count);

    return {
      totalActions,
      totalSavedKg: Math.round(totalSavedKg * 100) / 100,
      totalCarbonKg: Math.round(totalCarbonKg * 100) / 100,
      habits,
    };
  }, [scopedLogs]);

  // สรุปแคลอรี่และโปรตีนรายวัน (ย้อนหลัง 7 วันที่มีการบันทึก)
  const dailyNutritionData = useMemo(() => {
    const map = new Map<string, { dateKey: string; label: string; calories: number; protein: number }>();

    scopedLogs.forEach((l) => {
      const d = new Date(l.timestamp);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
        d.getDate()
      ).padStart(2, '0')}`;
      const existing = map.get(key) || {
        dateKey: key,
        label: formatShortThaiDate(key, lang),
        calories: 0,
        protein: 0,
      };
      existing.calories += l.calories || 0;
      existing.protein += l.protein || 0;
      map.set(key, existing);
    });

    return Array.from(map.values())
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
      .slice(-7);
  }, [scopedLogs, lang]);

  const avgDailyCalories = useMemo(() => {
    const foodDays = dailyNutritionData.filter((d) => d.calories > 0);
    if (foodDays.length === 0) return 0;
    return Math.round(foodDays.reduce((s, d) => s + d.calories, 0) / foodDays.length);
  }, [dailyNutritionData]);

  const avgDailyProtein = useMemo(() => {
    const foodDays = dailyNutritionData.filter((d) => d.protein > 0);
    if (foodDays.length === 0) return 0;
    return Math.round(foodDays.reduce((s, d) => s + d.protein, 0) / foodDays.length);
  }, [dailyNutritionData]);

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateGoals({
      dailyCalories: Math.max(500, Number(calInput) || 2000),
      dailyProtein: Math.max(20, Number(proInput) || 110),
    });
    setEditingGoals(false);
  };

  return (
    <div className="space-y-6">
      {/* ส่วนหัว + เลือกทริป + Export CSV */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#0F172A]">
            {isEN ? 'Insights · Mindful Spend · Bite · Trip' : 'สรุปยอด · เบาใจ เบากาย เบาโลก'}
          </h1>
          <p className="text-xs text-[#64748B] mt-0.5">
            {isEN
              ? 'Track trip budgets, daily calorie/protein trends, and your eco impact'
              : 'ติดตามงบทริป แนวโน้มแคลอรี่/โปรตีน และผลลัพธ์การดูแลโลกของคุณ'}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            aria-label={isEN ? 'Select trip for insights' : 'เลือกทริปสำหรับดูสรุป'}
            value={selectedTripId}
            onChange={(e) => setSelectedTripId(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[#CBD5E1] bg-white px-3.5 text-sm font-medium text-[#0F172A] focus:outline-2 focus:outline-[#0EA5E9]"
          >
            <option value="ALL">{isEN ? 'All Trips' : 'รวมทุกทริป'}</option>
            {trips.map((t) => (
              <option key={t.trip_id} value={t.trip_id}>
                {t.trip_name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => exportLogsToCSV(scopedLogs, trips)}
            disabled={scopedLogs.length === 0}
            className="min-h-[44px] px-3.5 rounded-xl border border-[#CBD5E1] bg-white text-xs sm:text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-45"
          >
            <Download className="w-4 h-4 text-[#0EA5E9]" />
            <span>{isEN ? 'Export CSV' : 'ส่งออก CSV'}</span>
          </button>
        </div>
      </div>

      {/* กริด 2 คอลัมน์บนเดสก์ท็อป: งบทริป + แยกตามหมวดหมู่ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ความคืบหน้างบทริป */}
        <section className="lg:col-span-7 rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#64748B]">
                {isEN ? 'Mindful Spend · Budget vs. Actual' : 'เบาใจ · งบประมาณเทียบค่าใช้จ่ายจริง'}
              </p>
              <p className="mt-1 text-3xl font-bold font-mono text-[#0F172A] tabular-nums">
                {formatBaht(totalSpent, lang)}
                <span className="text-base font-normal text-[#64748B]">
                  {' '}
                  / {formatBaht(totalBudget, lang)}
                </span>
              </p>
            </div>
            <div className="text-right">
              <p
                className={`text-xs font-semibold ${
                  budgetPercent > 100
                    ? 'text-[#E11D48]'
                    : budgetPercent >= 80
                    ? 'text-[#EA632E]'
                    : 'text-[#059669]'
                }`}
              >
                {budgetStatusLabel}
              </p>
              <p className="mt-1 text-sm font-mono font-semibold text-[#0F172A] tabular-nums">
                {budgetPercent}%
              </p>
            </div>
          </div>

          <div className="h-3.5 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                budgetPercent > 100
                  ? 'bg-[#E11D48]'
                  : budgetPercent >= 80
                  ? 'bg-[#FF7A45]'
                  : 'bg-[#10B981]'
              }`}
              style={{ width: `${Math.min(100, budgetPercent)}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-[#F1F5F9]">
            <div>
              <p className="text-xs text-[#64748B]">
                {remaining >= 0
                  ? isEN
                    ? 'Remaining Budget'
                    : 'งบคงเหลือ'
                  : isEN
                  ? 'Over Budget'
                  : 'ยอดเกินงบ'}
              </p>
              <p
                className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                  remaining < 0 ? 'text-[#E11D48]' : 'text-[#059669]'
                }`}
              >
                {formatBaht(Math.abs(remaining), lang)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#64748B]">
                {isEN ? 'Total Logged Entries' : 'จำนวนรายการที่บันทึก'}
              </p>
              <p className="mt-1 text-lg font-bold font-mono text-[#0F172A] tabular-nums">
                {isEN ? `${scopedLogs.length} entries` : `${scopedLogs.length} รายการ`}
              </p>
            </div>
          </div>
        </section>

        {/* สัดส่วนค่าใช้จ่ายตามหมวดหมู่ */}
        <section className="lg:col-span-5 rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-4">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            {isEN ? 'Spending by Category' : 'สัดส่วนค่าใช้จ่ายตามหมวดหมู่'}
          </h2>
          <div className="space-y-4">
            {categoryBreakdown.map((cat) => {
              const pct = totalSpent > 0 ? Math.round((cat.amount / totalSpent) * 100) : 0;
              return (
                <div key={cat.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#475569]">{cat.label}</span>
                    <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
                      {formatBaht(cat.amount, lang)}{' '}
                      <span className="text-[#64748B] font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: cat.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* กราฟแคลอรี่และโปรตีนรายวัน */}
      <section className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              {isEN ? 'Mindful Bite · Daily Calories & Protein' : 'เบากาย · แคลอรี่และโปรตีนรายวัน'}
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
              {isEN ? 'Avg ' : 'เฉลี่ย '}
              <span className="text-[#EA632E] font-medium">
                {formatNumber(avgDailyCalories, lang)} {isEN ? 'kcal/day' : 'kcal/วัน'}
              </span>{' '}
              · {isEN ? 'Avg protein ' : 'โปรตีนเฉลี่ย '}
              <span className="text-[#059669] font-medium">
                {formatNumber(avgDailyProtein, lang)}
                {isEN ? 'g/day' : 'g/วัน'}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setCalInput(String(goals.dailyCalories));
              setProInput(String(goals.dailyProtein));
              setEditingGoals((v) => !v);
            }}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF7A45]" />
            <span>
              {isEN
                ? `Daily Goals (${formatNumber(goals.dailyCalories, lang)} kcal / ${goals.dailyProtein}g)`
                : `ตั้งเป้ารายวัน (${formatNumber(goals.dailyCalories, lang)} kcal / ${goals.dailyProtein}g)`}
            </span>
          </button>
        </div>

        {editingGoals && (
          <form
            onSubmit={handleSaveGoals}
            className="rounded-2xl bg-[#F8FAFC] border border-[#E2E8F0] p-4 flex flex-wrap items-end gap-3"
          >
            <div className="flex-1 min-w-[130px]">
              <label htmlFor="goal-cal" className="block text-xs font-medium text-[#EA632E] mb-1">
                {isEN ? 'Daily Calorie Goal (kcal)' : 'เป้าแคลอรี่/วัน (kcal)'}
              </label>
              <input
                id="goal-cal"
                type="number"
                min="500"
                value={calInput}
                onChange={(e) => setCalInput(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-mono tabular-nums focus:outline-2 focus:outline-[#FF7A45]"
              />
            </div>
            <div className="flex-1 min-w-[130px]">
              <label htmlFor="goal-pro" className="block text-xs font-medium text-[#059669] mb-1">
                {isEN ? 'Daily Protein Goal (g)' : 'เป้าโปรตีน/วัน (กรัม)'}
              </label>
              <input
                id="goal-pro"
                type="number"
                min="20"
                value={proInput}
                onChange={(e) => setProInput(e.target.value)}
                className="w-full min-h-[42px] rounded-xl border border-[#CBD5E1] bg-white px-3 text-sm font-mono tabular-nums focus:outline-2 focus:outline-[#10B981]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-[#FF7A45] text-white text-sm font-semibold hover:bg-[#EA632E]"
            >
              {isEN ? 'Save Goals' : 'บันทึกเป้าหมาย'}
            </button>
          </form>
        )}

        {dailyNutritionData.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#64748B]">
            {isEN ? 'No nutrition data for this trip yet' : 'ยังไม่มีข้อมูลโภชนาการสำหรับทริปนี้'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* กราฟแคลอรี่ (สีส้ม #FF7A45) */}
            <div>
              <p className="text-xs font-medium text-[#475569] mb-3">
                {isEN
                  ? `Daily Calories (kcal) · Dashed line = ${formatNumber(goals.dailyCalories, lang)} kcal goal`
                  : `แคลอรี่สะสมรายวัน (kcal) · เส้นประคือเป้าหมาย ${formatNumber(goals.dailyCalories, lang)} kcal`}
              </p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dailyNutritionData}
                    margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => [
                        `${formatNumber(Number(val) || 0, lang)} kcal`,
                        isEN ? 'Calories' : 'แคลอรี่',
                      ]}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E2E8F0',
                        fontSize: 12,
                      }}
                    />
                    <ReferenceLine
                      y={goals.dailyCalories}
                      stroke="#EA632E"
                      strokeDasharray="4 4"
                    />
                    <Bar dataKey="calories" fill="#FF7A45" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* กราฟโปรตีน (สีเขียว #10B981) */}
            <div>
              <p className="text-xs font-medium text-[#475569] mb-3">
                {isEN
                  ? `Daily Protein (g) · Dashed line = ${formatNumber(goals.dailyProtein, lang)}g goal`
                  : `โปรตีนสะสมรายวัน (กรัม) · เส้นประคือเป้าหมาย ${formatNumber(goals.dailyProtein, lang)}g`}
              </p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={dailyNutritionData}
                    margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => [
                        `${formatNumber(Number(val) || 0, lang)} ${isEN ? 'g' : 'กรัม'}`,
                        isEN ? 'Protein' : 'โปรตีน',
                      ]}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E2E8F0',
                        fontSize: 12,
                      }}
                    />
                    <ReferenceLine
                      y={goals.dailyProtein}
                      stroke="#059669"
                      strokeDasharray="4 4"
                    />
                    <Bar dataKey="protein" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* เบาโลก: สรุปกิจกรรมรักษ์โลกและคาร์บอนฟุตพรินต์ */}
      <section className="rounded-3xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A] inline-flex items-center gap-2">
              <Leaf className="w-4 h-4 text-[#10B981]" />
              <span>
                {isEN
                  ? 'Mindful Trip · Eco Habits & Carbon Footprint'
                  : 'เบาโลก · รักษ์โลกและคาร์บอนฟุตพรินต์'}
              </span>
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              {isEN
                ? 'Summary of your planet-friendly actions and logged travel emissions'
                : 'รวมกิจกรรมดีต่อโลกที่ทำในทริปนี้ และคาร์บอนจากการเดินทางที่บันทึกไว้'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-[#D1FAE5] bg-[#F2FDF9] p-4">
            <p className="text-xs font-medium text-[#059669]">
              {isEN ? 'Total Eco Actions' : 'กิจกรรมเบาโลกสะสม'}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono text-[#0F172A] tabular-nums">
              {isEN ? `${ecoStats.totalActions} actions` : `${ecoStats.totalActions} ครั้ง`}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#64748B]">
              {isEN ? 'Estimated CO₂e Saved' : 'ช่วยลดคาร์บอนโดยประมาณ'}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono text-[#059669] tabular-nums">
              ~{formatCarbonKg(ecoStats.totalSavedKg, lang)}
            </p>
          </div>
          <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
            <p className="text-xs font-medium text-[#64748B]">
              {isEN ? 'Logged Travel Emissions' : 'คาร์บอนเดินทางที่บันทึก'}
            </p>
            <p className="mt-1 text-2xl font-bold font-mono text-[#0F172A] tabular-nums">
              {formatCarbonKg(ecoStats.totalCarbonKg, lang)}
            </p>
          </div>
        </div>

        {ecoStats.habits.length > 0 ? (
          <div className="space-y-3 pt-1">
            <p className="text-xs font-semibold text-[#475569]">
              {isEN ? 'Top Eco Habits' : 'กิจกรรมเบาโลกที่ทำบ่อยที่สุด'}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-3">
              {ecoStats.habits.map((habit) => {
                const maxCount = ecoStats.habits[0]?.count || 1;
                const widthPct = Math.round((habit.count / maxCount) * 100);
                return (
                  <div key={habit.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#334155]">
                        {isEN ? habit.labelEn : habit.label}
                      </span>
                      <span className="font-mono font-semibold text-[#059669] tabular-nums">
                        {isEN ? `${habit.count}×` : `${habit.count} ครั้ง`}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#10B981]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <p className="text-xs text-[#64748B] py-2">
            {isEN
              ? 'No eco actions logged for this trip yet — tap any eco habit when logging your next meal or trip.'
              : 'ยังไม่มีกิจกรรมเบาโลกในทริปนี้ — ลองแตะเลือกกิจกรรมรักษ์โลกเวลาบันทึกมื้ออาหารหรือการเดินทางครั้งถัดไป'}
          </p>
        )}
      </section>
    </div>
  );
};
