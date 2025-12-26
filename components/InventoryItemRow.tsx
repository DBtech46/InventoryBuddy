
import React from 'react';
import { SelectedItemState } from '../types';

interface InventoryItemRowProps {
  name: string;
  state: SelectedItemState | undefined;
  onStatusChange: (status: 'needed' | 'not-needed' | 'none') => void;
  onPromote?: () => void;
}

const InventoryItemRow: React.FC<InventoryItemRowProps> = ({ name, state, onStatusChange, onPromote }) => {
  const isNeeded = state?.status === 'needed';
  const isNotNeeded = state?.status === 'not-needed';
  const quantity = state?.quantity;

  return (
    <div className={`flex items-center gap-3 p-3 md:p-4 border-b md:border md:rounded-2xl border-gray-100 last:border-0 md:last:border transition-all ${isNotNeeded ? 'bg-gray-50 opacity-60' : 'bg-white shadow-sm md:hover:shadow-md md:hover:border-blue-100 md:mb-2'}`}>
      {/* Not Needed Button (X) */}
      <button
        onClick={() => onStatusChange(isNotNeeded ? 'none' : 'not-needed')}
        className={`w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-xl md:rounded-2xl transition-all border-2 ${
          isNotNeeded 
            ? 'bg-red-500 border-red-500 text-white shadow-lg shadow-red-100' 
            : 'border-gray-100 text-gray-300 hover:border-red-200 active:bg-red-50'
        }`}
        aria-label="Do not need"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {/* Item Name & Quantity Display */}
      <div className="flex-1 px-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className={`text-sm md:text-base font-bold truncate ${isNotNeeded ? 'text-gray-400 line-through' : 'text-gray-900'}`}>
            {name}
          </p>
          {onPromote && (
            <button 
              onClick={(e) => { e.stopPropagation(); onPromote(); }}
              className="text-[9px] font-black bg-blue-50 text-blue-500 px-2 py-0.5 rounded-full hover:bg-blue-100 transition-colors"
              title="Add permanently to list"
            >
              + LIST
            </button>
          )}
        </div>
        {isNeeded && quantity && (
          <p className="text-[10px] md:text-xs text-blue-600 font-black bg-blue-50 px-2.5 py-1 rounded-lg inline-block mt-1 uppercase tracking-wider">
            Qty: {quantity}
          </p>
        )}
      </div>

      {/* Needed Button (Checkmark) */}
      <button
        onClick={() => onStatusChange('needed')}
        className={`w-12 h-12 md:w-14 md:h-14 flex items-center justify-center rounded-xl md:rounded-2xl transition-all border-2 ${
          isNeeded 
            ? 'bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-100' 
            : 'border-gray-100 text-gray-300 hover:border-emerald-200 active:bg-emerald-50'
        }`}
        aria-label="I need this"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </button>
    </div>
  );
};

export default InventoryItemRow;
