'use client';
import { useState } from 'react';
import useSWR from 'swr';
import { toast } from 'sonner';
import type { WateringGroup, Plant } from '@/types/supabase';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const fetcher = (url: string) => fetch(url).then(r => r.json());

export default function GroupsPage() {
  const { data: groups, mutate } = useSWR<WateringGroup[]>('/api/groups', fetcher);
  const { data: plants } = useSWR<Plant[]>('/api/plants', fetcher);
  const [createOpen, setCreateOpen] = useState(false);
  const [editGroup, setEditGroup] = useState<WateringGroup | null>(null);
  const [deleteGroup, setDeleteGroup] = useState<WateringGroup | null>(null);
  const [waterGroup, setWaterGroup] = useState<WateringGroup | null>(null);
  const [formName, setFormName] = useState('');
  const [formDays, setFormDays] = useState('7');
  const [formColor, setFormColor] = useState('#7B9E87');

  function openCreate() { setFormName(''); setFormDays('7'); setFormColor('#7B9E87'); setCreateOpen(true); }
  function openEdit(g: WateringGroup) { setFormName(g.name); setFormDays(String(g.schedule_days)); setFormColor(g.color); setEditGroup(g); }

  async function handleSave() {
    if (editGroup) {
      await fetch(`/api/groups/${editGroup.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formName, schedule_days: Number(formDays), color: formColor }),
      });
      setEditGroup(null);
    } else {
      await fetch('/api/groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: formName, schedule_days: Number(formDays), color: formColor }),
      });
      setCreateOpen(false);
    }
    mutate();
  }

  async function handleDelete() {
    if (!deleteGroup) return;
    await fetch(`/api/groups/${deleteGroup.id}`, { method: 'DELETE' });
    setDeleteGroup(null);
    mutate();
  }

  async function handleWaterAll() {
    if (!waterGroup) return;
    await fetch(`/api/groups/${waterGroup.id}/water`, { method: 'POST' });
    setWaterGroup(null);
    toast.success(`💧 Watered all plants in ${waterGroup.name}!`);
    mutate();
  }

  const groupPlants = (groupId: string) => plants?.filter(p => p.watering_group_id === groupId) ?? [];

  return (
    <div className="p-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--color-text)' }}>Watering Groups</h1>
        <button
          onClick={openCreate}
          className="px-4 py-2 rounded-xl text-sm font-semibold text-white"
          style={{ background: 'var(--color-primary-brand)' }}
        >
          + New group
        </button>
      </div>

      {!groups?.length ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">💧</div>
          <p className="font-semibold mb-2" style={{ color: 'var(--color-text)' }}>No watering groups yet</p>
          <p className="text-sm mb-4" style={{ color: 'var(--color-muted-text)' }}>Group plants with similar watering needs</p>
          <button onClick={openCreate} className="px-6 py-2.5 rounded-xl font-semibold text-white" style={{ background: 'var(--color-primary-brand)' }}>
            Create first group
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {groups.map(group => {
            const members = groupPlants(group.id);
            return (
              <div key={group.id} className="rounded-2xl p-4 shadow-sm" style={{ background: 'var(--color-surface)' }}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full" style={{ background: group.color }} />
                    <div>
                      <p className="font-semibold" style={{ color: 'var(--color-text)' }}>{group.name}</p>
                      <p className="text-xs" style={{ color: 'var(--color-muted-text)' }}>Every {group.schedule_days} days · {members.length} plant{members.length !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(group)} className="text-xs px-2 py-1 rounded-lg" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Edit</button>
                    <button onClick={() => setDeleteGroup(group)} className="text-xs px-2 py-1 rounded-lg" style={{ color: 'var(--color-overdue)', border: '1px solid #e5e7eb' }}>Delete</button>
                  </div>
                </div>
                {members.length > 0 && (
                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex -space-x-2">
                      {members.slice(0, 6).map(p => (
                        <div key={p.id} className="w-8 h-8 rounded-full border-2 border-white overflow-hidden flex items-center justify-center text-xs" style={{ background: '#7B9E8740' }}>
                          {p.photo_url ? <img src={p.photo_url} alt={p.name} className="w-full h-full object-cover" /> : '🌿'}
                        </div>
                      ))}
                      {members.length > 6 && <div className="w-8 h-8 rounded-full border-2 border-white flex items-center justify-center text-xs" style={{ background: '#e5e7eb' }}>+{members.length - 6}</div>}
                    </div>
                    <button
                      onClick={() => setWaterGroup(group)}
                      className="ml-auto px-3 py-1.5 rounded-xl text-sm font-semibold text-white"
                      style={{ background: 'var(--color-primary-brand)' }}
                    >
                      💧 Water all
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Dialog */}
      <Dialog open={createOpen || !!editGroup} onOpenChange={() => { setCreateOpen(false); setEditGroup(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editGroup ? 'Edit group' : 'New watering group'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Name</label>
              <input type="text" className="w-full px-3 py-2 rounded-xl text-sm border outline-none" style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb' }} value={formName} onChange={e => setFormName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Interval (days)</label>
              <input type="number" className="w-full px-3 py-2 rounded-xl text-sm border outline-none" style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb' }} value={formDays} onChange={e => setFormDays(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--color-muted-text)' }}>Color</label>
              <input type="color" className="w-12 h-8 rounded cursor-pointer" value={formColor} onChange={e => setFormColor(e.target.value)} />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setCreateOpen(false); setEditGroup(null); }} className="flex-1 py-2.5 rounded-xl text-sm" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Cancel</button>
              <button onClick={handleSave} disabled={!formName} className="flex-2 py-2.5 px-6 rounded-xl font-semibold text-white disabled:opacity-40" style={{ background: 'var(--color-primary-brand)' }}>Save</button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete confirm */}
      <Dialog open={!!deleteGroup} onOpenChange={() => setDeleteGroup(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Delete group?</DialogTitle></DialogHeader>
          <p className="text-sm" style={{ color: 'var(--color-muted-text)' }}>Plants in this group will remain but will be unassigned.</p>
          <div className="flex gap-3 mt-4">
            <button onClick={() => setDeleteGroup(null)} className="flex-1 py-2.5 rounded-xl text-sm" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Cancel</button>
            <button onClick={handleDelete} className="flex-2 py-2.5 px-6 rounded-xl font-semibold text-white" style={{ background: 'var(--color-overdue)' }}>Delete</button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Water all confirm */}
      <Dialog open={!!waterGroup} onOpenChange={() => setWaterGroup(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Water all plants in {waterGroup?.name}?</DialogTitle></DialogHeader>
          <div className="space-y-2 my-2">
            {waterGroup && groupPlants(waterGroup.id).map(p => (
              <div key={p.id} className="text-sm px-3 py-2 rounded-lg" style={{ background: '#7B9E8710', color: 'var(--color-text)' }}>{p.name}</div>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={() => setWaterGroup(null)} className="flex-1 py-2.5 rounded-xl text-sm" style={{ color: 'var(--color-muted-text)', border: '1px solid #e5e7eb' }}>Cancel</button>
            <button onClick={handleWaterAll} className="flex-2 py-2.5 px-6 rounded-xl font-semibold text-white" style={{ background: 'var(--color-primary-brand)' }}>💧 Water all</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
