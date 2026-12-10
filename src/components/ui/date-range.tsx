import type { ChangeEvent } from "react";
export function DateRange({ from, to, onChange, onClear, error }: { from: string; to: string; onChange: (key: "from" | "to", value: string) => void; onClear?: () => void; error?: string }) {
 const change = (key: "from" | "to") => (event: ChangeEvent<HTMLInputElement>) => onChange(key, event.target.value);
 return <div className="torch-date-range"><div className="torch-date-fields"><label>From<input type="date" className="torch-field" min="1900-01-01" max={to || "2100-12-31"} value={from} onChange={change("from")}/></label><label>To<input type="date" className="torch-field" min={from || "1900-01-01"} max="2100-12-31" value={to} onChange={change("to")}/></label></div>{error ? <p className="torch-field-error" role="alert">{error}</p> : null}{onClear && <button type="button" className="torch-clear-dates" onClick={onClear}>Clear dates</button>}</div>;
}
