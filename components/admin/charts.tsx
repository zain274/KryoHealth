"use client";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
const C = ["#073B66", "#078F91", "#12A878", "#F59E0B", "#6366F1", "#EF4444", "#64748B", "#0EA5E9", "#A855F7"];
const fmt = (v: number) => `Rs. ${Number(v).toLocaleString("en-PK")}`;
type P = { label: string; value: number };
const Empty = () => <p className="grid h-full place-items-center text-sm text-ink/50">No data for this period</p>;

export function SalesLine({ data }: { data: P[] }) {
  if (!data.some((d) => d.value)) return <Empty />;
  return <ResponsiveContainer width="100%" height="100%"><LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}><CartesianGrid stroke="#E5EDF2" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} minTickGap={24} /><YAxis tick={{ fontSize: 11 }} width={48} /><Tooltip formatter={(v: number) => fmt(v)} /><Line dataKey="value" stroke="#078F91" strokeWidth={2.5} dot={false} /></LineChart></ResponsiveContainer>;
}
export function ValueBars({ data, color = "#073B66" }: { data: P[]; color?: string }) {
  if (!data.some((d) => d.value)) return <Empty />;
  return <ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}><CartesianGrid stroke="#E5EDF2" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={48} /><Tooltip formatter={(v: number) => fmt(v)} /><Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>;
}
export function StatusPie({ data }: { data: { name: string; value: number }[] }) {
  if (!data.length) return <Empty />;
  return <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="50%" outerRadius="80%" paddingAngle={2}>{data.map((_, i) => <Cell key={i} fill={C[i % C.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer>;
}
export function TopBars({ data }: { data: { name: string; qty: number }[] }) {
  if (!data.length) return <Empty />;
  return <ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}><CartesianGrid stroke="#E5EDF2" horizontal={false} /><XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} /><YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} tickFormatter={(s: string) => (s.length > 16 ? `${s.slice(0, 15)}…` : s)} /><Tooltip /><Bar dataKey="qty" name="Units sold" fill="#12A878" radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer>;
}
