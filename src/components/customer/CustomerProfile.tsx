import React, { useState } from 'react';
import { LogOut, RefreshCw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Designer } from '../../types/models';
import { Avatar, Button, InputField } from '../ui/primitives';

export function CustomerProfile({
  onSelectDesigner,
  onOpenLookboard,
}: {
  onSelectDesigner: (designer: Designer) => void;
  onOpenLookboard: () => void;
}) {
  const { state, updateProfile, switchRole, logout } = useApp();
  const user = state.currentUser;
  const [name, setName] = useState(user?.name ?? 'Priya Sharma');
  const [city, setCity] = useState(user?.city ?? 'Bengaluru');
  const saved = state.designers.filter((d) => state.favoriteDesignerIds.includes(d.id));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateProfile({ name: name.trim(), city: city.trim() });
  };

  return (
    <div className="px-5 py-6 lg:px-10 lg:py-9 space-y-8 max-w-3xl animate-sc-fade-up">
      <header className="flex items-center gap-4">
        <Avatar name={user?.name ?? 'Priya Sharma'} size="lg" />
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241C19]">
            {user?.name ?? 'Priya Sharma'}
          </h1>
          <p className="text-xs text-[#6E5F57]">
            Customer · {user?.city ?? 'Bengaluru'} · {user?.email}
          </p>
        </div>
      </header>

      <form
        onSubmit={handleSave}
        className="bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] p-6 space-y-4"
      >
        <h2 className="font-display text-2xl font-semibold text-[#241C19]">Account details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
          <InputField label="City" value={city} onChange={(e) => setCity(e.target.value)} />
        </div>
        <Button type="submit" size="sm">
          Save Changes
        </Button>
      </form>

      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold text-[#241C19]">
          Saved designers ({saved.length})
        </h2>
        {saved.length === 0 ? (
          <p className="text-sm text-[#6E5F57]">
            Tap the heart icon on any designer card to keep them here.
          </p>
        ) : (
          <div className="divide-y divide-[#ECE4D8] bg-[#FFFDF9] rounded-3xl border border-[#ECE4D8] overflow-hidden">
            {saved.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => onSelectDesigner(d)}
                className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-[#F2ECE3]/50 transition-colors cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[#241C19]">{d.name}</p>
                  <p className="text-xs text-[#6E5F57]">
                    {d.studioName} · {d.specializations[0]}
                  </p>
                </div>
                <span className="text-xs font-medium text-[#681E2B]">View</span>
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-wrap gap-3 pt-2 border-t border-[#E6DDD0]">
        <Button variant="rose" onClick={onOpenLookboard}>
          Open Complete Look Studio
        </Button>
        <Button variant="secondary" onClick={() => switchRole('designer')}>
          <RefreshCw className="w-4 h-4" />
          <span>Switch to Designer View</span>
        </Button>
        <Button variant="outline" onClick={logout}>
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </Button>
      </section>
    </div>
  );
}
