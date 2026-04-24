import "@tanstack/react-table";

declare module "@tanstack/react-table" {
  // oxlint-disable-next-line no-unused-vars
  interface ColumnMeta<TData, TValue> {
    className?: string; // Apply to both th and td
    tdClassName?: string;
    thClassName?: string;
    /** Human-readable name for column visibility / export UI */
    label?: string;
  }
}
