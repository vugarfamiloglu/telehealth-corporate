import { useEffect, useRef } from "react";
import {
  ArcElement, BarController, BarElement, CategoryScale, Chart, DoughnutController,
  Filler, LinearScale, Tooltip,
} from "chart.js";
import type { SpecialtyCount, TrendPoint } from "./types";

Chart.register(BarController, BarElement, DoughnutController, ArcElement, CategoryScale, LinearScale, Filler, Tooltip);

const v = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const SPEC_COLORS = ["--sage", "--sky", "--coral", "--violet", "--amber", "--mint"];

// Consultations over 7 days — rounded bars.
export function TrendBars({ data }: { data: TrendPoint[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const chart = useRef<Chart | null>(null);
  useEffect(() => {
    chart.current?.destroy();
    chart.current = new Chart(ref.current!.getContext("2d")!, {
      type: "bar",
      data: { labels: data.map((d) => d.label), datasets: [{ data: data.map((d) => d.count), backgroundColor: v("--sage"), borderRadius: 6, maxBarThickness: 30 }] },
      options: {
        responsive: true, maintainAspectRatio: false, animation: { duration: 700 },
        plugins: { legend: { display: false }, tooltip: { backgroundColor: v("--ink"), titleColor: v("--surface"), bodyColor: v("--surface"), padding: 10, cornerRadius: 8, bodyFont: { family: "Inter", size: 12 } } },
        scales: { x: { grid: { display: false }, ticks: { color: v("--ink-faint"), font: { family: "JetBrains Mono", size: 10 } } }, y: { beginAtZero: true, grid: { color: v("--line") }, ticks: { color: v("--ink-faint"), precision: 0, font: { family: "JetBrains Mono", size: 10 } } } },
      },
    });
    return () => chart.current?.destroy();
  }, [JSON.stringify(data)]);
  return <div style={{ height: 220 }}><canvas ref={ref} /></div>;
}

// Appointments by specialty — doughnut.
export function SpecialtyDonut({ data }: { data: SpecialtyCount[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const chart = useRef<Chart | null>(null);
  useEffect(() => {
    chart.current?.destroy();
    chart.current = new Chart(ref.current!.getContext("2d")!, {
      type: "doughnut",
      data: { labels: data.map((d) => d.label), datasets: [{ data: data.map((d) => d.count), backgroundColor: data.map((_, i) => v(SPEC_COLORS[i % SPEC_COLORS.length])), borderWidth: 0, hoverOffset: 6 }] },
      options: { responsive: true, maintainAspectRatio: false, cutout: "66%", plugins: { legend: { display: false }, tooltip: { backgroundColor: v("--ink"), titleColor: v("--surface"), bodyColor: v("--surface"), padding: 10, cornerRadius: 8, bodyFont: { family: "Inter", size: 12 } } } },
    });
    return () => chart.current?.destroy();
  }, [JSON.stringify(data)]);
  return <div style={{ height: 200 }}><canvas ref={ref} /></div>;
}

export { SPEC_COLORS };
