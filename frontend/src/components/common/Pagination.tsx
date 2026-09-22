import React from 'react';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (newPage: number) => void;
  onPageSizeChange?: (newPageSize: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, currentPage * pageSize);

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 bg-[#0d121f] border-t border-[#1e293b] text-xs text-slate-400">
      <div className="flex items-center space-x-2">
        <span>
          Showing <span className="font-medium text-slate-200">{startItem}</span> to{' '}
          <span className="font-medium text-slate-200">{endItem}</span> of{' '}
          <span className="font-medium text-slate-200">{totalItems}</span> incidents
        </span>

        {onPageSizeChange && (
          <div className="flex items-center space-x-1 pl-4 border-l border-[#1e293b]">
            <span>Rows:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="bg-[#111827] border border-[#1e293b] rounded px-1.5 py-0.5 text-slate-200 focus:outline-none focus:border-cyan-500 text-xs"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
        )}
      </div>

      <div className="flex items-center space-x-2">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="px-3 py-1 rounded bg-[#111827] hover:bg-[#1e293b] disabled:opacity-40 disabled:cursor-not-allowed border border-[#1e293b] text-slate-300 font-medium transition-colors"
        >
          Previous
        </button>

        <span className="font-mono text-slate-300">
          Page {currentPage} of {totalPages}
        </span>

        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="px-3 py-1 rounded bg-[#111827] hover:bg-[#1e293b] disabled:opacity-40 disabled:cursor-not-allowed border border-[#1e293b] text-slate-300 font-medium transition-colors"
        >
          Next
        </button>
      </div>
    </div>
  );
};
