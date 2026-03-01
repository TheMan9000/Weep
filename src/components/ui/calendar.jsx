import React, { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  format,
  addMonths,
  subMonths,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  isSameMonth,
  isSameDay,
  addDays,
  isBefore,
  isWithinInterval,
  startOfDay
} from "date-fns";
import { enUS } from "date-fns/locale";

function Calendar({ selected, onSelect, className }) {
  const [currentMonth, setCurrentMonth] = useState(selected?.from || new Date());

  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));

  const handleDayClick = (day) => {
    const clickedDay = startOfDay(day);
    if (!selected?.from) {
      onSelect({ from: clickedDay, to: undefined });
    } else if (selected.from && !selected.to) {
      if (isBefore(clickedDay, startOfDay(selected.from))) {
        onSelect({ from: clickedDay, to: undefined });
      } else {
        onSelect({ from: selected.from, to: clickedDay });
      }
    } else if (selected.from && selected.to) {
      // If you select again, it again selects the start date and end date
      onSelect({ from: clickedDay, to: undefined });
    }
  };

  const renderHeader = () => {
    return (
      <div className="pure-cal-header">
        <button type="button" onClick={prevMonth} className="pure-cal-nav">
          <ChevronLeft size={16} />
        </button>
        <div className="pure-cal-title">
          {format(currentMonth, "MMMM yyyy", { locale: enUS })}
        </div>
        <button type="button" onClick={nextMonth} className="pure-cal-nav">
          <ChevronRight size={16} />
        </button>
      </div>
    );
  };

  const renderDays = () => {
    const days =[];
    const startDate = startOfWeek(currentMonth, { weekStartsOn: 1 }); // Monday start

    for (let i = 0; i < 7; i++) {
      days.push(
        <div key={i} className="pure-cal-day-name">
          {format(addDays(startDate, i), "EE", { locale: enUS })}
        </div>
      );
    }
    return <div className="pure-cal-days-row">{days}</div>;
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

    const rows =[];
    let days =[];
    let day = startDate;
    let formattedDate = "";

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        formattedDate = format(day, "d");
        const cloneDay = day;
        
        const isSelectedStart = selected?.from && isSameDay(day, selected.from);
        const isSelectedEnd = selected?.to && isSameDay(day, selected.to);
        const isWithinSelection = selected?.from && selected?.to && isWithinInterval(day, { start: selected.from, end: selected.to });
        
        let cellClass = "pure-cal-cell";
        if (!isSameMonth(day, monthStart)) cellClass += " outside";
        if (isSelectedStart) cellClass += " selected-start";
        if (isSelectedEnd) cellClass += " selected-end";
        if (isWithinSelection && !isSelectedStart && !isSelectedEnd) cellClass += " selected-range";
        if (isSameDay(day, new Date())) cellClass += " today";
        if (isSelectedStart && !selected?.to) cellClass += " no-end";
        if (isSelectedStart && isSelectedEnd) cellClass += " single-day";

        days.push(
          <div
            key={day.toISOString()}
            className={cellClass}
            onClick={() => handleDayClick(cloneDay)}
          >
            <span>{formattedDate}</span>
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="pure-cal-grid" key={day.toISOString()}>
          {days}
        </div>
      );
      days =[];
    }
    return <div className="pure-cal-body">{rows}</div>;
  };

  return (
    <div className={`pure-css-calendar ${className || ""}`}>
      <style>{`
        .pure-css-calendar {
          background: #fff;
          border-radius: 1rem;
          padding: 1.25rem;
          width: 100%;
          max-width: 320px;
          box-sizing: border-box;
          font-family: inherit;
          user-select: none;
        }
        .pure-cal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1.25rem;
          padding: 0 0.25rem;
        }
        .pure-cal-title {
          font-weight: 700;
          font-size: 0.9rem;
          color: #1C1C1C;
          text-transform: capitalize;
        }
        .pure-cal-nav {
          background: transparent;
          border: 1px solid #E5E7EB;
          border-radius: 0.375rem;
          padding: 0.35rem;
          cursor: pointer;
          color: #6B7280;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.2s ease;
        }
        .pure-cal-nav:hover {
          background: #F3F4F6;
          color: #1C1C1C;
        }
        .pure-cal-days-row {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          margin-bottom: 0.5rem;
        }
        .pure-cal-day-name {
          text-align: center;
          font-size: 0.75rem;
          font-weight: 600;
          color: #9CA3AF;
        }
        .pure-cal-grid {
          display: grid;
          grid-template-columns: repeat(7, 1fr);
          gap: 0;
          margin-bottom: 4px;
        }
        .pure-cal-cell {
          position: relative;
          height: 2.5rem;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 0.875rem;
          cursor: pointer;
          color: #1C1C1C;
        }
        .pure-cal-cell span {
          position: relative;
          z-index: 2;
          width: 2.25rem;
          height: 2.25rem;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          transition: all 0.2s ease;
        }
        .pure-cal-cell:hover:not(.selected-start):not(.selected-end):not(.selected-range) span {
          background-color: #F3F4F6;
        }
        .pure-cal-cell.outside {
          color: #D1D5DB;
        }
        .pure-cal-cell.today:not(.selected-start):not(.selected-end):not(.selected-range) span {
          font-weight: bold;
          background-color: #F3F4F6;
          border: 1px solid #E5E7EB;
        }
        
        /* Range styling */
        .pure-cal-cell.selected-range {
          background-color: rgba(255, 212, 59, 0.3);
        }
        .pure-cal-cell.selected-start {
          background-color: rgba(255, 212, 59, 0.3);
          border-top-left-radius: 9999px;
          border-bottom-left-radius: 9999px;
        }
        .pure-cal-cell.selected-end {
          background-color: rgba(255, 212, 59, 0.3);
          border-top-right-radius: 9999px;
          border-bottom-right-radius: 9999px;
        }
        .pure-cal-cell.selected-start.no-end,
        .pure-cal-cell.single-day {
          background-color: transparent;
          border-radius: 0;
        }
        
        /* Selected points styling */
        .pure-cal-cell.selected-start span,
        .pure-cal-cell.selected-end span {
          background-color: #FFD43B;
          color: #1C1C1C;
          font-weight: bold;
          box-shadow: 0 2px 5px rgba(0,0,0,0.1);
        }
        .pure-cal-cell.selected-start:hover span,
        .pure-cal-cell.selected-end:hover span {
          opacity: 0.9;
        }
      `}</style>
      {renderHeader()}
      {renderDays()}
      {renderCells()}
    </div>
  );
}

Calendar.displayName = "Calendar";

export { Calendar };