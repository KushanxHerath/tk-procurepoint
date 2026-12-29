import type React from "react";
import "./TableHeader.css";

export interface Column {
  colName?: React.ReactNode;
  colData?: string;
  width?: string;
  flex: number | string;
  alignment: "al" | "ac" | "ar";
  paddingRight?: string;
  paddingLeft?: string;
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
            ...(col.paddingRight ? { paddingRight: col.paddingRight } : {}),
            ...(col.paddingLeft ? { paddingLeft: col.paddingLeft } : {}),
          }}
        >
          {col.colName}
        </div>
      ))}
    </div>
  );
}
