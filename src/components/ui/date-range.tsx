type DateChange = (key: "from" | "to", value: string) => void;
export function DateRange({ from, to, onChange, onInput, onClear, error }: { from: string; to: string; onChange: DateChange; onInput?: DateChange; onClear?: () => void; error?: string }) {
  return <div className="torch-date-range">
    <div className="torch-date-fields">
      <label>From<input type="date" className="torch-field" min="1900-01-01" max={to || "2100-12-31"} value={from}
        onInput={event => onInput?.("from", event.currentTarget.value)}
        onChange={event => onChange("from", event.currentTarget.value)}/></label>
      <label>To<input type="date" className="torch-field" min={from || "1900-01-01"} max="2100-12-31" value={to}
        onInput={event => onInput?.("to", event.currentTarget.value)}
        onChange={event => onChange("to", event.currentTarget.value)}/></label>
    </div>
    {error ? <p className="torch-field-error" role="alert">{error}</p> : null}
    {onClear && <button type="button" className="torch-clear-dates" onClick={onClear}>Clear dates</button>}
  </div>;
}
