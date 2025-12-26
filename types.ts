
export type SectionName = 'DEPOT' | 'STORE' | 'BAKERY' | 'OTHER';

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  section: SectionName;
}

export interface SelectedItemState {
  id: string;
  quantity: string;
  status: 'needed' | 'not-needed' | 'none';
}

export interface InventoryData {
  [section: string]: {
    [category: string]: string[];
  };
}
