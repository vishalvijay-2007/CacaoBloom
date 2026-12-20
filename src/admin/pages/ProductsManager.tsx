import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ImageUp, Loader2, Plus, Trash2, X } from 'lucide-react';
import { formatInr } from '../../shared/currency.ts';
import type { ChocolateType, Product } from '../../shared/types.ts';
import { adminFetch } from '../api.ts';

interface ProductFormState {
  id?: string;
  name: string;
  description: string;
  priceInr: number;
  piecesPerPack: number;
  category: Product['category'];
  imageUrl: string;
  available: boolean;
  featured: boolean;
  chocolateOptions: ChocolateType[];
  tastingNotes: string;
  allergens: string;
  shelfLife: string;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  description: '',
  priceInr: 99,
  piecesPerPack: 5,
  category: 'Fruit Dipped',
  imageUrl: '',
  available: true,
  featured: false,
  chocolateOptions: ['Dark Chocolate', 'White Chocolate'],
  tastingNotes: '',
  allergens: '',
  shelfLife: 'Best enjoyed chilled within 48 hours of delivery.',
};

export function ProductsManager() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ProductFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await adminFetch<{ products: Product[] }>('/api/admin/products');
      setProducts(res.products || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    try {
      setUploadingImg(true);
      const fd = new FormData();
      fd.append('image', file);
      const res = await adminFetch<{ url: string }>('/api/admin/upload/product', {
        method: 'POST',
        body: fd,
      });
      setEditing({ ...editing, imageUrl: res.url });
      setMessage('Product image uploaded.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.chocolateOptions.length === 0) {
      setMessage('Select at least one chocolate option.');
      return;
    }

    try {
      setSaving(true);
      setMessage(null);
      if (editing.id) {
        await adminFetch(`/api/admin/products/${encodeURIComponent(editing.id)}`, {
          method: 'PUT',
          body: JSON.stringify(editing),
        });
        setMessage('Product updated.');
      } else {
        await adminFetch('/api/admin/products', {
          method: 'POST',
          body: JSON.stringify(editing),
        });
        setMessage('New product created.');
      }
      setEditing(null);
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSaving(false);
    }
  };

  const toggleOption = (opt: ChocolateType) => {
    if (!editing) return;
    const exists = editing.chocolateOptions.includes(opt);
    const next = exists
      ? editing.chocolateOptions.filter((o) => o !== opt)
      : [...editing.chocolateOptions, opt];
    setEditing({ ...editing, chocolateOptions: next });
  };

  const handleToggleAvailability = async (product: Product) => {
    try {
      setMessage(null);
      await adminFetch(`/api/admin/products/${encodeURIComponent(product.id)}`, {
        method: 'PUT',
        body: JSON.stringify({ available: !product.available }),
      });
      setMessage(
        `${product.name} marked as ${!product.available ? 'Available' : 'Unavailable'}.`
      );
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to update availability.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await adminFetch(`/api/admin/products/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      setConfirmDeleteId(null);
      setMessage('Product removed.');
      await load();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DAD0] pb-5">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#241610]">
            Product Catalog
          </h1>
          <p className="mt-1 text-sm text-[#6D4735]">
            Update names, prices, descriptions, photos, availability, and Dark/White options.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing({ ...EMPTY_FORM })}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-md bg-[#241610] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#3A241A] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Product</span>
        </button>
      </div>

      {message && (
        <div className="rounded-md border border-[#E2DAD0] bg-white px-4 py-3 text-xs text-[#241610]">
          {message}
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-sm text-[#6D4735]">Loading products...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {products.map((p) => (
            <div
              key={p.id}
              className="flex flex-col justify-between gap-4 rounded-md border border-[#E2DAD0] bg-white p-5"
            >
              <div className="flex items-start gap-4">
                <div className="h-20 w-24 shrink-0 overflow-hidden rounded bg-[#F3EDE3]">
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center px-2 text-center text-[10px] text-[#6D4735]">
                      Studio Vector
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="truncate font-display text-lg font-semibold text-[#241610]">
                      {p.name}
                    </h2>
                    <span className="font-mono text-sm font-semibold tabular-nums text-[#241610]">
                      {formatInr(p.priceInr)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-[#513426]">{p.description}</p>
                  <div className="mt-2 text-[11px] text-[#6D4735]">
                    {p.piecesPerPack} pcs · {p.available ? 'Available' : 'Unavailable'} ·{' '}
                    {p.chocolateOptions.join(', ')}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#EFEAE3] pt-3">
                <button
                  type="button"
                  onClick={() => handleToggleAvailability(p)}
                  className={`rounded border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                    p.available
                      ? 'border-[#D97706]/40 text-[#92400E] hover:bg-[#FFFBEB]'
                      : 'border-[#15803D]/40 text-[#166534] hover:bg-[#F0FDF4]'
                  }`}
                >
                  {p.available ? 'Disable' : 'Enable'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      id: p.id,
                      name: p.name,
                      description: p.description,
                      priceInr: p.priceInr,
                      piecesPerPack: p.piecesPerPack,
                      category: p.category,
                      imageUrl: p.imageUrl,
                      available: p.available,
                      featured: p.featured,
                      chocolateOptions: p.chocolateOptions,
                      tastingNotes: p.tastingNotes || '',
                      allergens: p.allergens || '',
                      shelfLife: p.shelfLife || '',
                    })
                  }
                  className="rounded border border-[#E2DAD0] px-3 py-1.5 text-xs font-medium text-[#241610] hover:bg-[#FAF7F2] cursor-pointer"
                >
                  Edit
                </button>
                {confirmDeleteId === p.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      className="rounded bg-[#991B1B] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7F1D1D] cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded border border-[#E2DAD0] px-2.5 py-1.5 text-xs text-[#513426] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(p.id)}
                    className="inline-flex items-center gap-1 rounded border border-[#DC2626]/25 px-3 py-1.5 text-xs font-medium text-[#991B1B] hover:bg-[#FEF2F2] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Product Editor Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B100B]/55 p-4">
          <form
            onSubmit={handleSave}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-md bg-white p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFEAE3] pb-3">
              <h2 className="font-display text-xl font-semibold text-[#241610]">
                {editing.id ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-1 text-[#6D4735] hover:text-[#241610] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <label className="block font-medium text-[#513426]">
                Product Name *
                <input
                  required
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 text-sm text-[#241610]"
                />
              </label>

              <label className="block font-medium text-[#513426]">
                Description *
                <textarea
                  required
                  rows={2}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="mt-1 w-full rounded border border-[#E2DAD0] px-3 py-2 text-sm text-[#241610]"
                />
              </label>

              <div className="grid grid-cols-3 gap-3">
                <label className="block font-medium text-[#513426]">
                  Price (INR) *
                  <input
                    required
                    type="number"
                    min={1}
                    value={editing.priceInr}
                    onChange={(e) =>
                      setEditing({ ...editing, priceInr: Number(e.target.value) })
                    }
                    className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 text-sm text-[#241610]"
                  />
                </label>
                <label className="block font-medium text-[#513426]">
                  Pieces / Pack
                  <input
                    type="number"
                    min={1}
                    value={editing.piecesPerPack}
                    onChange={(e) =>
                      setEditing({ ...editing, piecesPerPack: Number(e.target.value) })
                    }
                    className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] px-3 text-sm text-[#241610]"
                  />
                </label>
                <label className="block font-medium text-[#513426]">
                  Category
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        category: e.target.value as Product['category'],
                      })
                    }
                    className="mt-1 min-h-[40px] w-full rounded border border-[#E2DAD0] bg-white px-2 text-sm text-[#241610]"
                  >
                    <option value="Fruit Dipped">Fruit Dipped</option>
                    <option value="Signature">Signature</option>
                    <option value="Crunch & Nut">Crunch & Nut</option>
                  </select>
                </label>
              </div>

              <div>
                <span className="font-medium text-[#513426]">Product Image</span>
                <div className="mt-1.5 flex items-center gap-3">
                  <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded border border-[#E2DAD0] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#241610] hover:border-[#B08A4E]">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                    {uploadingImg ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImageUp className="h-3.5 w-3.5" />
                    )}
                    <span>Upload Image</span>
                  </label>
                  <input
                    type="text"
                    value={editing.imageUrl}
                    onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                    placeholder="Or paste image URL"
                    className="min-h-[38px] flex-1 rounded border border-[#E2DAD0] px-3 text-xs text-[#241610]"
                  />
                </div>
              </div>

              <div>
                <span className="font-medium text-[#513426]">Chocolate Options</span>
                <div className="mt-1.5 flex gap-4">
                  {(['Dark Chocolate', 'White Chocolate'] as ChocolateType[]).map((opt) => (
                    <label key={opt} className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={editing.chocolateOptions.includes(opt)}
                        onChange={() => toggleOption(opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-6">
                <label className="inline-flex items-center gap-2 font-medium text-[#513426]">
                  <input
                    type="checkbox"
                    checked={editing.available}
                    onChange={(e) => setEditing({ ...editing, available: e.target.checked })}
                  />
                  <span>Available for ordering</span>
                </label>
                <label className="inline-flex items-center gap-2 font-medium text-[#513426]">
                  <input
                    type="checkbox"
                    checked={editing.featured}
                    onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                  />
                  <span>Featured on homepage</span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-[#EFEAE3] pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="min-h-[40px] rounded border border-[#E2DAD0] px-4 text-xs font-medium text-[#241610] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[40px] items-center gap-2 rounded bg-[#241610] px-5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#3A241A] disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Product</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
