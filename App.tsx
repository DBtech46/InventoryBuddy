
import React, { useState, useMemo, useEffect } from 'react';
import { SectionName, SelectedItemState, InventoryData } from './types';
import { INVENTORY_DATA } from './constants';
import InventoryItemRow from './components/InventoryItemRow';
import QuantityModal from './components/QuantityModal';
import ConfirmModal from './components/ConfirmModal';
import PromotionModal from './components/PromotionModal';

const App: React.FC = () => {
  const [activeSection, setActiveSection] = useState<SectionName>('DEPOT');
  const [searchTerm, setSearchTerm] = useState('');
  const [selections, setSelections] = useState<Record<string, SelectedItemState>>({});
  const [editingItem, setEditingItem] = useState<{ id: string; name: string } | null>(null);
  const [showExportOptions, setShowExportOptions] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  
  const [dynamicInventory, setDynamicInventory] = useState<InventoryData>(() => {
    const saved = localStorage.getItem('inventory_dynamic_data');
    return saved ? JSON.parse(saved) : { OTHER: { "TEMPORARY ITEMS": [] } };
  });

  const [newItemName, setNewItemName] = useState('');
  const [promotingItem, setPromotingItem] = useState<string | null>(null);

  useEffect(() => {
    const savedSelections = localStorage.getItem('inventory_selections');
    if (savedSelections) {
      try {
        setSelections(JSON.parse(savedSelections));
      } catch (e) {
        console.error("Failed to load saved state", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('inventory_selections', JSON.stringify(selections));
  }, [selections]);

  useEffect(() => {
    localStorage.setItem('inventory_dynamic_data', JSON.stringify(dynamicInventory));
  }, [dynamicInventory]);

  const fullInventory = useMemo(() => {
    const base: InventoryData = JSON.parse(JSON.stringify(INVENTORY_DATA));
    Object.entries(dynamicInventory).forEach(([section, categories]) => {
      if (!base[section]) base[section] = {};
      Object.entries(categories).forEach(([category, items]) => {
        if (!base[section][category]) base[section][category] = [];
        const combined = [...new Set([...base[section][category], ...(items as string[])])];
        base[section][category] = combined;
      });
    });
    return base;
  }, [dynamicInventory]);

  const handleStatusChange = (id: string, name: string, status: 'needed' | 'not-needed' | 'none') => {
    if (status === 'needed') {
      setEditingItem({ id, name });
    } else if (status === 'none') {
      const newSelections = { ...selections };
      delete newSelections[id];
      setSelections(newSelections);
    } else {
      setSelections(prev => ({
        ...prev,
        [id]: { id, status, quantity: '' }
      }));
    }
  };

  const handleQuantityConfirm = (quantity: string) => {
    if (editingItem) {
      setSelections(prev => ({
        ...prev,
        [editingItem.id]: { id: editingItem.id, status: 'needed', quantity }
      }));
      setEditingItem(null);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName.trim()) return;
    const upperName = newItemName.trim().toUpperCase();
    setDynamicInventory(prev => {
      const next = { ...prev };
      if (!next.OTHER) next.OTHER = { "TEMPORARY ITEMS": [] };
      if (!next.OTHER["TEMPORARY ITEMS"].includes(upperName)) {
        next.OTHER["TEMPORARY ITEMS"] = [upperName, ...next.OTHER["TEMPORARY ITEMS"]];
      }
      return next;
    });
    setNewItemName('');
  };

  const handlePromoteItem = (section: SectionName, category: string) => {
    if (!promotingItem) return;
    const itemToMove = promotingItem;
    setDynamicInventory(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      if (next.OTHER && next.OTHER["TEMPORARY ITEMS"]) {
        next.OTHER["TEMPORARY ITEMS"] = next.OTHER["TEMPORARY ITEMS"].filter((i: string) => i !== itemToMove);
      }
      if (!next[section]) next[section] = {};
      if (!next[section][category]) next[section][category] = [];
      if (!next[section][category].includes(itemToMove)) {
        next[section][category].push(itemToMove);
      }
      return next;
    });
    setPromotingItem(null);
  };

  const clearInventory = () => {
    setSelections({});
    setShowClearConfirm(false);
  };

  const toggleCategory = (category: string) => {
    const newCollapsed = new Set(collapsedCategories);
    if (newCollapsed.has(category)) {
      newCollapsed.delete(category);
    } else {
      newCollapsed.add(category);
    }
    setCollapsedCategories(newCollapsed);
  };

  const generateListText = () => {
    let text = `--- INVENTORY LIST (${new Date().toLocaleDateString()}) ---\n\n`;
    (['DEPOT', 'STORE', 'BAKERY', 'OTHER'] as SectionName[]).forEach(section => {
      const sectionData = fullInventory[section];
      if (!sectionData) return;
      let sectionContent = '';
      Object.entries(sectionData).forEach(([category, items]) => {
        let categoryContent = '';
        (items as string[]).forEach(itemId => {
          const selection = selections[itemId];
          if (selection && selection.status === 'needed') {
            categoryContent += `• ${itemId}: ${selection.quantity || 'Qty not set'}\n`;
          }
        });
        if (categoryContent) {
          sectionContent += `[ ${category} ]\n${categoryContent}\n`;
        }
      });
      if (sectionContent) {
        text += `== ${section} ==\n${sectionContent}\n`;
      }
    });
    const finalResult = text.trim();
    return finalResult.length > 50 ? finalResult : "";
  };

  const exportToNotes = async () => {
    const text = generateListText();
    if (!text) {
      alert("Please check some items first.");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      alert("List copied! Paste it into Notes.");
      setShowExportOptions(false);
    } catch (err) {
      alert("Failed to copy list.");
    }
  };

  const exportByEmail = () => {
    const text = generateListText();
    if (!text) {
      alert("Please check some items first.");
      return;
    }
    const mailto = `mailto:?subject=Inventory List ${new Date().toLocaleDateString()}&body=${encodeURIComponent(text)}`;
    window.location.href = mailto;
    setShowExportOptions(false);
  };

  const exportByText = () => {
    const text = generateListText();
    if (!text) {
      alert("Please check some items first.");
      return;
    }
    const sms = `sms:?body=${encodeURIComponent(text)}`;
    window.location.href = sms;
    setShowExportOptions(false);
  };

  const copyAppLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      alert("App URL copied! Send this to your phone.");
      setShowExportOptions(false);
    } catch (err) {
      alert("Failed to copy link.");
    }
  };

  const counts = useMemo(() => {
    return (Object.values(selections) as SelectedItemState[]).reduce((acc: { needed: number; notNeeded: number }, item: SelectedItemState) => {
      if (item.status === 'needed') acc.needed++;
      if (item.status === 'not-needed') acc.notNeeded++;
      return acc;
    }, { needed: 0, notNeeded: 0 });
  }, [selections]);

  const displayData = useMemo(() => {
    if (!searchTerm.trim()) {
      return { [activeSection]: fullInventory[activeSection] || {} };
    }
    const term = searchTerm.toLowerCase();
    const filtered: any = {};
    (Object.keys(fullInventory) as SectionName[]).forEach(section => {
      const sectionMatches: any = {};
      const sectionData = fullInventory[section];
      if (sectionData) {
        Object.entries(sectionData).forEach(([category, items]) => {
          const matches = (items as string[]).filter(item => item.toLowerCase().includes(term));
          if (matches.length > 0) {
            sectionMatches[category] = matches;
          }
        });
      }
      if (Object.keys(sectionMatches).length > 0) {
        filtered[section] = sectionMatches;
      }
    });
    return filtered;
  }, [searchTerm, activeSection, fullInventory]);

  return (
    <div className="flex flex-col h-screen max-w-md md:max-w-5xl mx-auto bg-gray-50 shadow-2xl relative">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20 shadow-sm">
        <div className="px-4 md:px-8 pt-4 pb-3">
          <div className="flex justify-between items-center mb-1">
            <h1 className="text-xl md:text-2xl font-black text-gray-900 tracking-tighter">INVENTORY BUDDY</h1>
            <button onClick={() => setShowClearConfirm(true)} className="text-[10px] md:text-xs font-black text-red-500 uppercase tracking-[0.2em] bg-red-50 hover:bg-red-100 px-3 md:px-5 py-2 rounded-xl transition-colors">Clear All</button>
          </div>
          <div className="flex gap-6 text-[10px] md:text-xs font-black text-gray-400 uppercase tracking-widest mb-4">
            <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-200"></span> {counts.needed} Needed</span>
            <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-sm shadow-red-200"></span> {counts.notNeeded} Skipped</span>
          </div>
          <div className="relative group max-w-2xl">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            <input type="text" placeholder="Search across all sections..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="block w-full pl-12 pr-12 py-3.5 md:py-4 border-2 border-gray-100 rounded-2xl bg-gray-50 text-base font-medium focus:ring-8 focus:ring-blue-50 focus:border-blue-500 focus:bg-white transition-all outline-none" />
          </div>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto pb-40 scroll-smooth">
        {activeSection === 'OTHER' && !searchTerm && (
          <div className="p-4 md:p-8">
            <div className="bg-white p-6 md:p-8 rounded-[2.5rem] shadow-sm border-2 border-blue-50 max-w-2xl">
              <h3 className="text-xs font-black text-blue-600 uppercase tracking-widest mb-4">Add Custom Item</h3>
              <form onSubmit={handleAddItem} className="flex gap-3">
                <input type="text" placeholder="Item name..." value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className="flex-1 bg-gray-50 border-none rounded-2xl px-6 py-4 text-base font-bold focus:ring-2 focus:ring-blue-500 transition-all" />
                <button type="submit" className="bg-blue-600 text-white w-14 h-14 rounded-2xl flex items-center justify-center shadow-xl shadow-blue-100 hover:bg-blue-700 active:scale-90 transition-all">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" /></svg>
                </button>
              </form>
            </div>
          </div>
        )}

        {Object.entries(displayData).map(([section, categories]) => (
          <div key={section} className="mb-4">
            {searchTerm && <div className="bg-blue-600 text-white px-6 md:px-8 py-3 text-[10px] md:text-xs font-black uppercase tracking-[0.2em] sticky top-0 z-10 shadow-lg">Section: {section}</div>}
            {Object.entries(categories as any).map(([category, items]) => {
              const isCollapsed = !searchTerm && collapsedCategories.has(category);
              return (
                <div key={category} className="mb-4">
                  <button onClick={() => toggleCategory(category)} className={`w-full flex items-center justify-between bg-gray-50 text-gray-500 px-6 md:px-8 py-4 text-[10px] md:text-xs font-black uppercase tracking-[0.2em] sticky z-10 border-b border-gray-100 text-left transition-colors hover:bg-gray-100 ${searchTerm ? 'top-[44px] md:top-[48px]' : 'top-0'}`}>
                    <span>{category} <span className="ml-2 opacity-40 font-bold">({(items as string[]).length})</span></span>
                    <svg className={`h-5 w-5 transition-transform duration-300 ${isCollapsed ? '-rotate-90' : 'rotate-0'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  {!isCollapsed && (
                    <div className="grid grid-cols-1 md:grid-cols-2 md:gap-x-4 px-0 md:px-4 mt-1">
                      {(items as string[]).map(itemName => (
                        <div key={itemName} className="md:mb-1">
                          <InventoryItemRow name={itemName} state={selections[itemName]} onStatusChange={(status) => handleStatusChange(itemName, itemName, status)} onPromote={section === 'OTHER' ? () => setPromotingItem(itemName) : undefined} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </main>

      <div className="fixed bottom-32 md:bottom-36 right-8 md:right-12 z-20 flex flex-col items-center">
        <span className="bg-blue-600 text-white text-[10px] font-black px-3 py-1 rounded-full mb-2 shadow-lg animate-bounce uppercase">Share List</span>
        <button onClick={() => setShowExportOptions(true)} className="w-16 h-16 md:w-20 md:h-20 bg-blue-600 rounded-[2rem] flex items-center justify-center shadow-2xl shadow-blue-200 text-white hover:bg-blue-700 active:scale-90 transition-all">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 md:h-10 md:w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
        </button>
      </div>

      {!searchTerm && (
        <nav className="bg-white/90 backdrop-blur-md border-t border-gray-100 grid grid-cols-4 fixed bottom-0 left-0 right-0 max-w-md md:max-w-5xl mx-auto z-30 pb-safe shadow-[0_-15px_50px_-15px_rgba(0,0,0,0.15)] rounded-t-[2.5rem]">
          {(['DEPOT', 'STORE', 'BAKERY', 'OTHER'] as SectionName[]).map(section => (
            <button key={section} onClick={() => setActiveSection(section)} className={`flex flex-col items-center justify-center py-7 px-1 relative transition-all ${activeSection === section ? 'text-blue-600 scale-110' : 'text-gray-300 hover:text-gray-500'}`}>
              <span className="text-[10px] md:text-xs font-black uppercase tracking-[0.2em]">{section}</span>
              {activeSection === section && <div className="absolute top-0 left-1/2 -translate-x-1/2 h-1.5 w-8 bg-blue-600 rounded-b-full"></div>}
            </button>
          ))}
        </nav>
      )}

      {editingItem && <QuantityModal itemName={editingItem.name} initialValue={selections[editingItem.id]?.quantity || ''} onConfirm={handleQuantityConfirm} onCancel={() => setEditingItem(null)} />}
      {promotingItem && <PromotionModal itemName={promotingItem} inventoryData={fullInventory} onConfirm={handlePromoteItem} onCancel={() => setPromotingItem(null)} />}
      {showClearConfirm && <ConfirmModal title="Clear Everything?" message="This will reset all your checks and quantities." onConfirm={clearInventory} onCancel={() => setShowClearConfirm(false)} confirmText="Clear List" />}

      {showExportOptions && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4 bg-black/50 backdrop-blur-md" onClick={() => setShowExportOptions(false)}>
          <div className="w-full max-w-sm bg-white rounded-[3rem] shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-300" onClick={e => e.stopPropagation()}>
            <div className="p-10">
              <h3 className="text-2xl font-black text-gray-900 mb-10 text-center uppercase tracking-tighter">Share Inventory</h3>
              <div className="space-y-4">
                <button onClick={exportToNotes} className="w-full flex items-center justify-between p-5 bg-amber-50 hover:bg-amber-100 rounded-2xl transition-all">
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-amber-500 shadow-sm"><svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg></div>
                    <span className="font-bold text-amber-900 text-base">Copy for Notes</span>
                  </div>
                </button>
                <button onClick={exportByText} className="w-full flex items-center justify-between p-5 bg-emerald-50 hover:bg-emerald-100 rounded-2xl transition-all">
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-emerald-500 shadow-sm"><svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg></div>
                    <span className="font-bold text-emerald-900 text-base">Text Message</span>
                  </div>
                </button>
                <button onClick={exportByEmail} className="w-full flex items-center justify-between p-5 bg-blue-50 hover:bg-blue-100 rounded-2xl transition-all">
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-blue-500 shadow-sm"><svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg></div>
                    <span className="font-bold text-blue-900 text-base">Email List</span>
                  </div>
                </button>
                <div className="h-px bg-gray-100 my-4"></div>
                <button onClick={copyAppLink} className="w-full flex items-center justify-between p-5 bg-gray-50 hover:bg-gray-100 rounded-2xl transition-all">
                  <div className="flex items-center gap-5">
                    <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center text-gray-500 shadow-sm"><svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg></div>
                    <span className="font-bold text-gray-700 text-base">Copy App Link</span>
                  </div>
                </button>
              </div>
              <button onClick={() => setShowExportOptions(false)} className="w-full mt-10 py-3 text-gray-300 font-black uppercase tracking-[0.3em] text-[10px]">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
