import type { Budget } from "@/content/projects";

/** A measured value against its stated budget. Renders only real numbers. */
export function BudgetBar({ budget }: { budget: Budget }) {
  const pct = (budget.used / budget.budget) * 100;
  const headroom = budget.budget - budget.used;
  const round = (n: number) => Number(n.toFixed(1));

  return (
    <div className="budget">
      <h3>{budget.title}</h3>
      <p className="cap">{budget.caption}</p>
      <div className="track">
        <div className="fill" style={{ width: `${pct}%` }} />
        <div className="tick" style={{ left: `${pct}%` }} />
      </div>
      <div className="axis mono">
        <span>0 {budget.unit}</span>
        <span>
          {budget.budget} {budget.unit} — budget
        </span>
      </div>
      <div className="legend mono">
        <span>
          <i className="swatch" />
          mean <b>{round(budget.used)} {budget.unit}</b>
        </span>
        <span>headroom <b>{round(headroom)} {budget.unit}</b></span>
        <span>utilisation <b>{round(pct)}%</b></span>
      </div>
    </div>
  );
}
