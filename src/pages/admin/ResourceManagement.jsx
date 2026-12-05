import React, { useState, useEffect, useRef } from 'react';
import { Upload, Trash2, Search, Video, Music, FileText, FolderOpen, CloudUpload, X } from 'lucide-react';
import api from '../../services/api';
import { Button, Card, CardHeader, PageHeader, Badge, EmptyState, Skeleton, Field, inputCls, notify, confirmDialog } from '../../components/ui';

const TYPE = {
    video: { icon: Video, tone: 'violet', cls: 'bg-primary-50 text-primary' },
    audio: { icon: Music, tone: 'cyan', cls: 'bg-cyan-50 text-cyan-700' },
    tutorial: { icon: FileText, tone: 'amber', cls: 'bg-amber-50 text-amber-700' },
};

const ResourceManagement = () => {
    const [resources, setResources] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [dragOver, setDragOver] = useState(false);
    const [formData, setFormData] = useState({ title: '', description: '', file: null });
    const fileRef = useRef(null);

    const fetchResources = async () => {
        try {
            const params = searchTerm ? { search: searchTerm } : {};
            const response = await api.get('/admin/resources', { params });
            setResources(response.data.data || response.data);
        } catch (error) {
            console.error('Failed to fetch resources:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const id = setTimeout(fetchResources, 200);
        return () => clearTimeout(id);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [searchTerm]);

    const pickFile = (file) => {
        if (!file) return;
        setFormData(f => ({ ...f, file, title: f.title || file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ') }));
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!formData.file || !formData.title) return notify.error('Please choose a file and enter a title.');
        setUploading(true);
        try {
            const data = new FormData();
            data.append('file', formData.file);
            data.append('title', formData.title);
            data.append('description', formData.description);
            await api.post('/admin/resources/upload', data, { headers: { 'Content-Type': 'multipart/form-data' } });
            notify.success(`“${formData.title}” published to the resource library.`);
            setFormData({ title: '', description: '', file: null });
            if (fileRef.current) fileRef.current.value = '';
            fetchResources();
        } catch {
            notify.error('Upload failed.');
        } finally {
            setUploading(false);
        }
    };

    const handleDelete = async (r) => {
        const ok = await confirmDialog({ title: `Delete “${r.title}”?`, message: 'It will be removed from the resource library for everyone.', confirmLabel: 'Delete', tone: 'danger' });
        if (!ok) return;
        try {
            await api.delete(`/admin/resources/${r.id}/delete`);
            notify.success('Resource deleted.');
            fetchResources();
        } catch {
            notify.error('Delete failed.');
        }
    };

    return (
        <>
            <PageHeader eyebrow="Administration" title="Resources" subtitle="Publish accessible learning material: sign-language videos, audiobooks and guides." />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <Card className="h-fit lg:sticky lg:top-24">
                    <CardHeader title="Upload a resource" icon={Upload} />
                    <form onSubmit={handleUpload} className="space-y-4">
                        <div
                            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                            onDragLeave={() => setDragOver(false)}
                            onDrop={(e) => { e.preventDefault(); setDragOver(false); pickFile(e.dataTransfer.files?.[0]); }}
                            onClick={() => fileRef.current?.click()}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileRef.current?.click(); } }}
                            role="button" tabIndex={0} aria-label="Choose a file to upload"
                            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition ${dragOver ? 'border-primary bg-primary-50' : 'border-slate-200 hover:border-primary-200 hover:bg-slate-50'}`}>
                            <CloudUpload size={28} className="text-primary" />
                            {formData.file ? (
                                <div className="mt-2 flex items-center gap-2 text-sm">
                                    <span className="max-w-[180px] truncate font-semibold text-neutral-darkest">{formData.file.name}</span>
                                    <button type="button" onClick={(e) => { e.stopPropagation(); setFormData(f => ({ ...f, file: null })); if (fileRef.current) fileRef.current.value = ''; }} className="rounded p-0.5 text-slate-400 hover:text-red-600" aria-label="Remove file"><X size={14} /></button>
                                </div>
                            ) : (
                                <>
                                    <p className="mt-2 text-sm font-semibold text-neutral-darkest">Drop a file or click to browse</p>
                                    <p className="text-xs text-neutral-medium">Video, audio, image or PDF</p>
                                </>
                            )}
                            <input ref={fileRef} type="file" className="sr-only" accept="video/*,audio/*,image/*,.pdf" onChange={(e) => pickFile(e.target.files?.[0])} />
                        </div>
                        <Field label="Title" htmlFor="r-title" required>
                            <input id="r-title" className={inputCls} value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                        </Field>
                        <Field label="Description" htmlFor="r-desc">
                            <textarea id="r-desc" rows="3" className={inputCls} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                        </Field>
                        <Button type="submit" icon={Upload} loading={uploading} className="w-full">Publish resource</Button>
                    </form>
                </Card>

                <div className="lg:col-span-2">
                    <div className="relative mb-4">
                        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input type="search" aria-label="Search resources" placeholder="Search resources…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`${inputCls} pl-10`} />
                    </div>
                    {loading ? (
                        <div className="space-y-3">{[0, 1, 2].map(i => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>
                    ) : resources.length === 0 ? (
                        <EmptyState icon={FolderOpen} title="No resources yet" description="Upload your first resource using the form." />
                    ) : (
                        <ul className="space-y-3">
                            {resources.map(r => {
                                const t = TYPE[r.category] || TYPE.tutorial;
                                return (
                                    <li key={r.id}>
                                        <Card className="flex items-center gap-4 !p-4">
                                            <span className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${t.cls}`}><t.icon size={22} /></span>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex flex-wrap items-center gap-2"><p className="truncate font-semibold text-neutral-darkest">{r.title}</p><Badge tone={t.tone}>{r.category}</Badge></div>
                                                <p className="truncate text-sm text-neutral-medium">{r.description || 'No description'}</p>
                                                <p className="text-xs text-slate-400">{r.file_size && r.file_size !== '—' ? `${r.file_size} · ` : ''}{r.created_at && new Date(r.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                                            </div>
                                            {r.url && <Button size="xs" variant="secondary" as="a" href={r.url} target="_blank" rel="noreferrer">Open</Button>}
                                            <Button size="xs" variant="ghost" icon={Trash2} className="text-red-600 hover:bg-red-50" onClick={() => handleDelete(r)} aria-label={`Delete ${r.title}`} />
                                        </Card>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>
        </>
    );
};

export default ResourceManagement;
