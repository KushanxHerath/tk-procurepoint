import "./TableHeader.css";

export interface Column {
  colName?: string;
  colData?: string;
  width?: string;
  flex: number | string;
  alignment: "al" | "ac" | "ar";
}

export interface TableHeaderProps {
  columns: Column[];
}

export function TableHeader({ columns }: TableHeaderProps) {
  return (
    <div className="container-th">
      {columns.map((col, index) => (
        <div
          key={index}
          className={`col ${col.alignment}`}
          style={{
            flexGrow: col.flex,
            width: col.width,
          }}
        >
          {col.colName}
        </div>
      ))}
    </div>
  );
}
