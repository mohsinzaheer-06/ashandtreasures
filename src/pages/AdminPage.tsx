import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Edit3,
  Film,
  Image as ImageIcon,
  Lock,
  LogOut,
  MessageCircle,
  Package,
  Plus,
  RefreshCw,
  Settings,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatPKR, useStore } from '../context/StoreContext';
import { SafeImage } from '../components/SafeImage';
import { SeoHead } from '../components/SeoHead';
import { safeFetchJson } from '../utils/api';
import {
  formatFileSize,
  inferVideoMimeType,
  inferVideoTypeFromUrl,
  syncMediaOrder,
} from '../utils/media';
import type {
  DiscountCode,
  GemstoneType,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductVideoAspectRatio,
  ReturnRequest,
  StoreSettings,
  WhatsAppLog,
} from '../types';

const ADMIN_TOKEN_KEY = 'ash_treasures_admin_token';

const CATEGORIES: ProductCategory[] = [
  'Gemstone Necklaces',
  'Bracelets',
  'Pendants',
  'Beads',
  'Earrings',
  "Men's Bracelets",
  "Men's Rings",
  'Gua Sha Stones',
  'Stone Art',
];

const GEMSTONES: GemstoneType[] = [
  'Lapis Lazuli',
  'Jasper',
  'Green Jasper',
  'Red Jasper',
  'Turkish Blue Chalcedony',
  'K2 Jasper',
  'Kunzite',
  'Nephrite Jade',
];

interface AdminOverviewData {
  orders: Order[];
  products: Product[];
  discountCodes: DiscountCode[];
  settings: StoreSettings;
  whatsappLogs: WhatsAppLog[];
  returnRequests: ReturnRequest[];
  envStatus: {
    whatsappCloudApiConfigured: boolean;
    whatsappPhoneNumberIdSet: boolean;
    whatsappBusinessNumber: string;
    onlineGatewayConfigured: boolean;
    maxVideoUploadMb?: number;
    maxImageUploadMb?: number;
    mediaStorageProvider?: 'cloudinary' | 'local';
  };
}

const ASPECT_RATIO_OPTIONS: Array<{ value: ProductVideoAspectRatio; label: string }> = [
  { value: '9:16', label: '9:16 · Portrait Model (Recommended)' },
  { value: '4:5', label: '4:5 · Editorial Portrait' },
  { value: '3:4', label: '3:4 · Classic Studio Portrait' },
  { value: '1:1', label: '1:1 · Square Frame' },
  { value: '16:9', label: '16:9 · Wide Landscape' },
];

export function AdminPage() {
  const { refreshStore, showToast } = useStore();
  const [token, setToken] = useState<string>(() => sessionStorage.getItem(ADMIN_TOKEN_KEY) || '');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<
    'orders' | 'products' | 'whatsapp' | 'coupons' | 'returns' | 'settings'
  >('orders');

  // Product editor state
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [videoUploadProgress, setVideoUploadProgress] = useState(0);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [mediaFeedback, setMediaFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Coupon form state
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percentage' | 'fixed'>('percentage');
  const [newCouponValue, setNewCouponValue] = useState('10');
  const [newCouponMin, setNewCouponMin] = useState('2000');
  const [newCouponDesc, setNewCouponDesc] = useState('');

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<StoreSettings | null>(null);

  const fetchOverview = useCallback(async (authToken: string) => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await safeFetchJson<AdminOverviewData>('/api/admin/overview', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        setToken('');
        setData(null);
        return;
      }
      if (res.ok && res.data) {
        setData(res.data);
        setSettingsDraft(res.data.settings);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchOverview(token);
    }
  }, [token, fetchOverview]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);
    try {
      const res = await safeFetchJson<{ token?: string; error?: string }>('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (res.isStaticFallback) {
        setAuthError('Store Owner Portal requires the live Node/Express server.');
        setLoggingIn(false);
        return;
      }
      if (!res.ok || !res.data?.token) {
        setAuthError(res.error || 'Invalid passcode');
        setLoggingIn(false);
        return;
      }
      sessionStorage.setItem(ADMIN_TOKEN_KEY, res.data.token);
      setToken(res.data.token);
      setPassword('');
    } catch {
      setAuthError('Network error signing in.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setToken('');
    setData(null);
  };

  const authFetch = (url: string, init: RequestInit = {}) =>
    fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(init.headers || {}),
      },
    });

  const updateOrder = async (
    orderId: string,
    patch: { status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    const res = await authFetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      showToast('Order updated');
      fetchOverview(token);
    }
  };

  const resendOrderWhatsApp = async (orderId: string) => {
    const res = await authFetch(`/api/admin/orders/${orderId}/resend-whatsapp`, {
      method: 'POST',
    });
    if (res.ok) {
      const json = await res.json();
      showToast(`WhatsApp notification status: ${json.log?.status}`);
      fetchOverview(token);
    }
  };

  const retryWhatsAppLog = async (logId: string) => {
    const res = await authFetch(`/api/admin/whatsapp-logs/${logId}/retry`, {
      method: 'POST',
    });
    if (res.ok) {
      const json = await res.json();
      showToast(`Retry result: ${json.log?.status}`);
      fetchOverview(token);
    }
  };

  const maxVideoUploadMb = data?.envStatus.maxVideoUploadMb || 50;
  const maxImageUploadMb = data?.envStatus.maxImageUploadMb || 10;
  const mediaStorageProvider = data?.envStatus.mediaStorageProvider || 'local';

  const uploadMediaFile = (
    file: File,
    kind: 'image' | 'video',
    onProgress?: (pct: number) => void
  ): Promise<{
    url: string;
    mediaKind: 'image' | 'video';
    mimeType: string;
    videoType?: string;
    bytes: number;
    storageProvider: string;
  }> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', `/api/admin/upload-media?kind=${kind}`, true);
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
      xhr.setRequestHeader('x-media-kind', kind);
      xhr.setRequestHeader('x-file-name', encodeURIComponent(file.name));

      xhr.upload.onprogress = (evt) => {
        if (evt.lengthComputable && onProgress) {
          onProgress(Math.min(99, Math.round((evt.loaded / evt.total) * 100)));
        }
      };

      xhr.onload = () => {
        try {
          const json = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && json.url) {
            onProgress?.(100);
            resolve(json);
          } else {
            reject(new Error(json.error || `Upload failed (${xhr.status})`));
          }
        } catch {
          reject(new Error('Unexpected upload response from server.'));
        }
      };

      xhr.onerror = () => reject(new Error('Network error while uploading media.'));
      xhr.send(file);
    });

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0 || !editingProduct) return;

    setMediaFeedback(null);
    setUploadingImg(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        if (file.size > maxImageUploadMb * 1024 * 1024) {
          throw new Error(`${file.name} exceeds ${maxImageUploadMb} MB image limit.`);
        }
        const res = await uploadMediaFile(file, 'image');
        uploadedUrls.push(res.url);
      }

      setEditingProduct((prev) => {
        if (!prev) return prev;
        const nextImages = [...(prev.images || []), ...uploadedUrls];
        return {
          ...prev,
          images: nextImages,
          mediaOrder: syncMediaOrder(nextImages, prev.videoUrl, prev.mediaOrder),
        };
      });
      setMediaFeedback({
        type: 'success',
        message: `${uploadedUrls.length} photo${uploadedUrls.length > 1 ? 's' : ''} uploaded.`,
      });
      showToast('Photo uploaded');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Image upload failed.';
      setMediaFeedback({ type: 'error', message: msg });
      showToast(msg);
    } finally {
      setUploadingImg(false);
    }
  };

  const handleVideoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingProduct) return;

    setMediaFeedback(null);
    const allowedExt = /\.(mp4|webm|mov)$/i.test(file.name);
    const allowedMime = ['video/mp4', 'video/webm', 'video/quicktime'].includes(
      (file.type || '').toLowerCase()
    );
    if (!allowedExt && !allowedMime) {
      const msg = 'Unsupported video format. Please upload MP4, WebM, or QuickTime (MOV).';
      setMediaFeedback({ type: 'error', message: msg });
      showToast(msg);
      return;
    }

    if (file.size > maxVideoUploadMb * 1024 * 1024) {
      const msg = `Video (${formatFileSize(file.size)}) exceeds the ${maxVideoUploadMb} MB limit.`;
      setMediaFeedback({ type: 'error', message: msg });
      showToast(msg);
      return;
    }

    const previousVideoUrl = editingProduct.videoUrl;
    setUploadingVideo(true);
    setVideoUploadProgress(4);

    try {
      const res = await uploadMediaFile(file, 'video', (pct) => setVideoUploadProgress(pct));
      setEditingProduct((prev) => {
        if (!prev) return prev;
        const nextImages = prev.images || [];
        return {
          ...prev,
          videoUrl: res.url,
          videoType: res.videoType || inferVideoTypeFromUrl(res.url),
          videoAspectRatio: prev.videoAspectRatio || '9:16',
          mediaOrder: syncMediaOrder(nextImages, res.url, prev.mediaOrder),
        };
      });

      if (previousVideoUrl && previousVideoUrl.startsWith('/uploads/') && previousVideoUrl !== res.url) {
        authFetch('/api/admin/upload-media', {
          method: 'DELETE',
          body: JSON.stringify({ url: previousVideoUrl }),
        }).catch(() => undefined);
      }

      setMediaFeedback({
        type: 'success',
        message: `Model video uploaded (${formatFileSize(res.bytes)}). Save product to publish.`,
      });
      showToast('Model video uploaded');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Video upload failed.';
      setMediaFeedback({ type: 'error', message: msg });
      showToast(msg);
    } finally {
      setUploadingVideo(false);
    }
  };

  const handleVideoThumbUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !editingProduct) return;

    if (file.size > maxImageUploadMb * 1024 * 1024) {
      const msg = `Thumbnail exceeds ${maxImageUploadMb} MB limit.`;
      setMediaFeedback({ type: 'error', message: msg });
      return;
    }

    setMediaFeedback(null);
    setUploadingThumb(true);
    try {
      const res = await uploadMediaFile(file, 'image');
      setEditingProduct((prev) => (prev ? { ...prev, videoThumbnailUrl: res.url } : prev));
      setMediaFeedback({ type: 'success', message: 'Video poster thumbnail uploaded.' });
      showToast('Poster thumbnail uploaded');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Thumbnail upload failed.';
      setMediaFeedback({ type: 'error', message: msg });
      showToast(msg);
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleDeleteProductVideo = () => {
    if (!editingProduct) return;
    const oldUrl = editingProduct.videoUrl;
    const oldThumb = editingProduct.videoThumbnailUrl;
    setEditingProduct((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        videoUrl: '',
        videoThumbnailUrl: '',
        videoType: undefined,
        mediaOrder: (prev.mediaOrder || []).filter((item) => item.type !== 'video'),
      };
    });
    if (oldUrl && oldUrl.startsWith('/uploads/')) {
      authFetch('/api/admin/upload-media', {
        method: 'DELETE',
        body: JSON.stringify({ url: oldUrl }),
      }).catch(() => undefined);
    }
    if (oldThumb && oldThumb.startsWith('/uploads/') && !(editingProduct.images || []).includes(oldThumb)) {
      authFetch('/api/admin/upload-media', {
        method: 'DELETE',
        body: JSON.stringify({ url: oldThumb }),
      }).catch(() => undefined);
    }
    setMediaFeedback({ type: 'success', message: 'Video removed. Save product to confirm.' });
  };

  const moveGalleryItem = (index: number, direction: -1 | 1) => {
    if (!editingProduct) return;
    const currentOrder = syncMediaOrder(
      editingProduct.images || [],
      editingProduct.videoUrl,
      editingProduct.mediaOrder
    );
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= currentOrder.length) return;
    const reordered = [...currentOrder];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(nextIdx, 0, moved);
    const reorderedImages = reordered
      .filter((m) => m.type === 'image')
      .map((m) => m.url);
    setEditingProduct({
      ...editingProduct,
      images: reorderedImages,
      mediaOrder: reordered,
    });
  };

  const saveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const isNew = !editingProduct.id;
    const url = isNew ? '/api/admin/products' : `/api/admin/products/${editingProduct.id}`;
    const method = isNew ? 'POST' : 'PUT';
    const payload: Partial<Product> = {
      ...editingProduct,
      videoUrl: editingProduct.videoUrl?.trim() || '',
      videoThumbnailUrl: editingProduct.videoThumbnailUrl?.trim() || '',
      mediaOrder: syncMediaOrder(
        editingProduct.images || [],
        editingProduct.videoUrl,
        editingProduct.mediaOrder
      ),
    };
    const res = await authFetch(url, {
      method,
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showToast(isNew ? 'Product created' : 'Product updated');
      setEditingProduct(null);
      setMediaFeedback(null);
      await fetchOverview(token);
      await refreshStore();
    } else {
      const err = await res.json();
      showToast(err.error || 'Failed to save product');
    }
  };

  const deleteProduct = async (id: string) => {
    const res = await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showToast('Product deleted');
      await fetchOverview(token);
      await refreshStore();
    }
  };

  const createCoupon = async (e: FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/coupons', {
      method: 'POST',
      body: JSON.stringify({
        code: newCouponCode,
        type: newCouponType,
        value: Number(newCouponValue),
        minOrderAmount: Number(newCouponMin),
        description: newCouponDesc,
      }),
    });
    if (res.ok) {
      showToast('Discount code added');
      setNewCouponCode('');
      setNewCouponDesc('');
      fetchOverview(token);
    }
  };

  const toggleCoupon = async (coupon: DiscountCode) => {
    const res = await authFetch(`/api/admin/coupons/${coupon.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ active: !coupon.active }),
    });
    if (res.ok) fetchOverview(token);
  };

  const deleteCoupon = async (id: string) => {
    const res = await authFetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
    if (res.ok) fetchOverview(token);
  };

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsDraft),
    });
    if (res.ok) {
      showToast('Store settings saved');
      await fetchOverview(token);
      await refreshStore();
    }
  };

  const updateReturnStatus = async (
    id: string,
    status: ReturnRequest['status']
  ) => {
    const res = await authFetch(`/api/admin/returns/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showToast('Return request updated');
      fetchOverview(token);
    }
  };

  if (!token) {
    return (
      <div className="py-10 sm:py-16 px-4">
        <SeoHead
          title="Store Owner Portal — Ash & Treasures"
          description="Admin authentication for Ash & Treasures order and catalogue management."
        />
        <div className="max-w-md mx-auto bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 text-[#263B32]">
            <Lock className="w-5 h-5 text-[#B69A65]" />
            <h1 className="font-serif text-2xl font-medium">Store Owner Portal</h1>
          </div>
          <p className="text-xs text-[#57534E] leading-relaxed break-words">
            Sign in with your administrator passcode configured in server environment variables (
            <code>ADMIN_PASSWORD</code>, default demo passcode: <code>ash-treasures-admin-2026</code>
            ).
          </p>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#263B32] mb-1.5">
                Administrator Passcode
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter passcode"
                className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm focus:outline-none focus:border-[#B69A65]"
              />
            </div>
            {authError && <p className="text-xs text-[#ba1a1a]">{authError}</p>}
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full h-11 rounded-lg bg-[#263B32] text-white text-sm font-semibold hover:bg-[#10251D]"
            >
              {loggingIn ? 'Verifying...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const totalRevenue =
    data?.orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + o.total, 0) || 0;

  return (
    <div className="section-py-compact min-h-[80vh]">
      <SeoHead
        title="Admin Dashboard — Ash & Treasures"
        description="Manage orders, gemstone catalogue, inventory, discount codes, and WhatsApp Business notifications."
      />

      <div className="container-atelier space-y-6 sm:space-y-8">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8DDCC] pb-6">
          <div>
            <p className="text-xs font-semibold tracking-[0.1em] uppercase text-[#725B2C] mb-1">
              Store Management
            </p>
            <h1 className="fluid-page-title font-medium text-[#263B32]">
              Ash &amp; Treasures Atelier Admin
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => fetchOverview(token)}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg border border-[#E8DDCC] bg-white text-xs font-semibold text-[#263B32] hover:border-[#B69A65]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </div>

        {/* Metrics */}
        {data && (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="bg-white border border-[#E8DDCC] rounded-xl p-4 sm:p-5">
              <div className="text-xs text-[#57534E]">Total Orders</div>
              <div className="font-serif text-2xl sm:text-3xl font-medium text-[#263B32] mt-1 tabular-nums">
                {data.orders.length}
              </div>
            </div>
            <div className="bg-white border border-[#E8DDCC] rounded-xl p-4 sm:p-5">
              <div className="text-xs text-[#57534E]">Active Revenue</div>
              <div className="font-serif text-2xl sm:text-3xl font-medium text-[#263B32] mt-1 tabular-nums break-words">
                {formatPKR(totalRevenue)}
              </div>
            </div>
            <div className="bg-white border border-[#E8DDCC] rounded-xl p-4 sm:p-5">
              <div className="text-xs text-[#57534E]">Catalogue Pieces</div>
              <div className="font-serif text-2xl sm:text-3xl font-medium text-[#263B32] mt-1 tabular-nums">
                {data.products.length}
              </div>
            </div>
            <div className="bg-white border border-[#E8DDCC] rounded-xl p-4 sm:p-5">
              <div className="text-xs text-[#57534E]">WhatsApp Cloud API</div>
              <div className="text-sm font-semibold text-[#263B32] mt-2">
                {data.envStatus.whatsappCloudApiConfigured
                  ? 'Live Credentials Active'
                  : 'Awaiting Env Credentials'}
              </div>
              <div className="text-[11px] text-[#57534E] mt-0.5 break-all">
                Business: +{data.envStatus.whatsappBusinessNumber}
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 border-b border-[#E8DDCC] pb-3">
          {[
            { id: 'orders', label: 'Orders', icon: Package },
            { id: 'products', label: 'Products & Inventory', icon: Edit3 },
            { id: 'whatsapp', label: 'WhatsApp API Logs', icon: MessageCircle },
            { id: 'coupons', label: 'Discount Codes', icon: Tag },
            { id: 'returns', label: 'Return Requests', icon: RefreshCw },
            { id: 'settings', label: 'Store Settings', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`shrink-0 inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-[#263B32] text-white'
                    : 'bg-white border border-[#E8DDCC] text-[#252525] hover:border-[#B69A65]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ORDERS TAB */}
        {data && activeTab === 'orders' && (
          <div className="space-y-4">
            {data.orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#E8DDCC] rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#E8DDCC]/70 pb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <h3 className="font-serif text-lg sm:text-xl font-medium text-[#263B32] break-words">
                        #{order.orderNumber} — {order.customer.fullName}
                      </h3>
                      <span className="text-xs font-semibold text-[#725B2C] uppercase">
                        {order.paymentMethod.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] mt-1 break-words">
                      Phone: {order.customer.phone} · WhatsApp: {order.customer.whatsapp} ·{' '}
                      {order.customer.address}, {order.customer.city}, {order.customer.province}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-end gap-3">
                    <div>
                      <label className="block text-[10px] uppercase text-[#57534E] mb-0.5">
                        Order Status
                      </label>
                      <select
                        value={order.status}
                        onChange={(e) =>
                          updateOrder(order.id, { status: e.target.value as OrderStatus })
                        }
                        className="h-10 px-2.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs font-semibold text-[#263B32]"
                      >
                        <option value="pending">Pending</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="processing">Processing</option>
                        <option value="shipped">Shipped</option>
                        <option value="delivered">Delivered</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] uppercase text-[#57534E] mb-0.5">
                        Payment Status
                      </label>
                      <select
                        value={order.paymentStatus}
                        onChange={(e) =>
                          updateOrder(order.id, {
                            paymentStatus: e.target.value as PaymentStatus,
                          })
                        }
                        className="h-10 px-2.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs font-semibold text-[#263B32]"
                      >
                        <option value="pending">Pending</option>
                        <option value="awaiting_verification">Awaiting Verification</option>
                        <option value="paid">Paid</option>
                        <option value="failed">Failed</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => resendOrderWhatsApp(order.id)}
                      className="inline-flex items-center gap-1.5 h-10 px-3 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32] hover:bg-[#E8DDCC]/40"
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      Notify WhatsApp ({order.whatsappNotificationStatus})
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center text-xs">
                  <div className="md:col-span-8 space-y-1">
                    {order.items.map((item, i) => (
                      <div key={i} className="text-[#252525]">
                        <strong>{item.quantity}x</strong> {item.name} ({item.selectedSize},{' '}
                        {item.selectedColor}) —{' '}
                        <span className="tabular-nums">{formatPKR(item.lineTotal)}</span>
                      </div>
                    ))}
                    {order.customer.orderNotes && (
                      <p className="text-[#57534E] italic pt-1">
                        Note: {order.customer.orderNotes}
                      </p>
                    )}
                  </div>
                  <div className="md:col-span-4 md:text-right tabular-nums">
                    <div className="text-[#57534E]">
                      Subtotal: {formatPKR(order.subtotal)} · Shipping:{' '}
                      {order.shippingFee === 0 ? 'Free' : formatPKR(order.shippingFee)}
                    </div>
                    <div className="text-base font-semibold text-[#263B32] mt-0.5">
                      Total: {formatPKR(order.total)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* PRODUCTS TAB */}
        {data && activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#57534E]">
                Sample seed items are clearly marked so you can edit prices, upload studio images,
                or replace them with live inventory.
              </p>
              <button
                type="button"
                onClick={() =>
                  setEditingProduct({
                    name: '',
                    category: 'Bracelets',
                    collection: 'women',
                    gemstone: 'Lapis Lazuli',
                    price: 4500,
                    stock: 10,
                    sizes: ['Standard'],
                    colors: ['Natural'],
                    images: [],
                    shortDescription: '',
                    description: '',
                    isBestseller: false,
                  })
                }
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
              >
                <Plus className="w-4 h-4" />
                Add New Product
              </button>
            </div>

            {editingProduct && (
              <form
                onSubmit={saveProduct}
                className="bg-white border border-[#B69A65] rounded-2xl p-4 sm:p-6 space-y-4"
              >
                <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#263B32]">
                  {editingProduct.id ? `Edit ${editingProduct.name}` : 'Add New Gemstone Piece'}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Product Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={editingProduct.name || ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, name: e.target.value })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Category *
                    </label>
                    <select
                      value={editingProduct.category || 'Bracelets'}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          category: e.target.value as ProductCategory,
                        })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Gemstone *
                    </label>
                    <select
                      value={editingProduct.gemstone || 'Lapis Lazuli'}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          gemstone: e.target.value as GemstoneType,
                        })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    >
                      {GEMSTONES.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Collection *
                    </label>
                    <select
                      value={editingProduct.collection || 'women'}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          collection: e.target.value as Product['collection'],
                        })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    >
                      <option value="women">Women&apos;s Collection</option>
                      <option value="men">Men&apos;s Collection</option>
                      <option value="stone-art">Stone Art &amp; Wellness</option>
                      <option value="unisex">Unisex</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Sale Price (PKR) *
                    </label>
                    <input
                      type="number"
                      required
                      value={editingProduct.price ?? ''}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Original Price (optional, PKR)
                    </label>
                    <input
                      type="number"
                      value={editingProduct.originalPrice ?? ''}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          originalPrice: e.target.value ? Number(e.target.value) : undefined,
                        })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Stock Quantity *
                    </label>
                    <input
                      type="number"
                      required
                      value={editingProduct.stock ?? 0}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm tabular-nums"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#263B32] mb-1">
                      Sizes (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={(editingProduct.sizes || []).join(', ')}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          sizes: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-2 sm:pt-6">
                    <input
                      id="isBestseller"
                      type="checkbox"
                      checked={Boolean(editingProduct.isBestseller)}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, isBestseller: e.target.checked })
                      }
                      className="accent-[#263B32] w-4 h-4"
                    />
                    <label htmlFor="isBestseller" className="text-xs font-semibold text-[#263B32]">
                      Feature in Bestselling Collection
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#263B32] mb-1">
                    Short Description
                  </label>
                  <input
                    type="text"
                    value={editingProduct.shortDescription || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, shortDescription: e.target.value })
                    }
                    className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#263B32] mb-1">
                    Full Description
                  </label>
                  <textarea
                    rows={3}
                    value={editingProduct.description || ''}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, description: e.target.value })
                    }
                    className="w-full p-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                  />
                </div>

                {/* Unified Product Media & Model Video Manager */}
                <div className="space-y-5 pt-2 border-t border-[#E8DDCC]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-medium text-[#263B32]">
                        Product Photos &amp; Model Video (&ldquo;See It In Motion&rdquo;)
                      </h3>
                      <p className="text-xs text-[#57534E]">
                        Storage: <strong className="uppercase">{mediaStorageProvider}</strong> ·
                        Images up to {maxImageUploadMb} MB · Videos (MP4/WebM/MOV) up to{' '}
                        {maxVideoUploadMb} MB
                      </p>
                    </div>
                  </div>

                  {mediaFeedback && (
                    <div
                      role="status"
                      className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border ${
                        mediaFeedback.type === 'error'
                          ? 'bg-[#ffdad6]/60 border-[#ba1a1a]/30 text-[#8c1d18]'
                          : 'bg-[#FCF9F3] border-[#B69A65]/50 text-[#263B32]'
                      }`}
                    >
                      {mediaFeedback.message}
                    </div>
                  )}

                  {/* Images Grid */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold text-[#263B32]">
                      Product Images (PNG, JPG, WebP)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      {(editingProduct.images || []).map((img, i) => (
                        <div
                          key={`${img}-${i}`}
                          className="relative w-24 h-20 rounded-xl overflow-hidden border border-[#E8DDCC] bg-[#F6F3ED] group"
                        >
                          <SafeImage src={img} alt="" className="w-full h-full object-cover" />
                          {i === 0 && (
                            <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#263B32]/90 text-[9px] font-semibold text-white">
                              Cover
                            </span>
                          )}
                          <button
                            type="button"
                            aria-label="Remove image"
                            onClick={() => {
                              const remaining = (editingProduct.images || []).filter(
                                (_, idx) => idx !== i
                              );
                              setEditingProduct({
                                ...editingProduct,
                                images: remaining,
                                mediaOrder: syncMediaOrder(
                                  remaining,
                                  editingProduct.videoUrl,
                                  editingProduct.mediaOrder
                                ),
                              });
                            }}
                            className="absolute top-1 right-1 bg-white/95 rounded p-1 text-[#ba1a1a] shadow-xs"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}

                      <label className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-[#B69A65] text-xs font-semibold text-[#263B32] cursor-pointer hover:bg-[#FCF9F3]">
                        <Upload className="w-3.5 h-3.5 text-[#B69A65]" />
                        <span>{uploadingImg ? 'Uploading...' : 'Upload Photos'}</span>
                        <input
                          type="file"
                          multiple
                          accept="image/png,image/jpeg,image/webp"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* Model Video Upload & Settings */}
                  <div className="bg-[#FCF9F3] border border-[#E8DDCC] rounded-xl p-4 sm:p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <Film className="w-4 h-4 text-[#B69A65]" />
                        <span className="text-xs font-semibold text-[#263B32]">
                          Model Wearing Video (See It In Motion)
                        </span>
                      </div>
                      <span className="text-[11px] text-[#57534E]">
                        Shows real scale, movement &amp; drape on model
                      </span>
                    </div>

                    {uploadingVideo && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#263B32]">
                          <span>Uploading Model Video...</span>
                          <span className="tabular-nums">{videoUploadProgress}%</span>
                        </div>
                        <div className="w-full h-2 rounded-full bg-[#E8DDCC] overflow-hidden">
                          <div
                            className="h-full bg-[#263B32] transition-all duration-200"
                            style={{ width: `${videoUploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {editingProduct.videoUrl ? (
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                        <div className="md:col-span-5 bg-[#10251D] rounded-xl overflow-hidden border border-[#E8DDCC] flex items-center justify-center max-h-72">
                          <video
                            key={editingProduct.videoUrl}
                            src={editingProduct.videoUrl}
                            poster={
                              editingProduct.videoThumbnailUrl ||
                              editingProduct.images?.[0] ||
                              undefined
                            }
                            controls
                            playsInline
                            preload="metadata"
                            className="max-h-72 w-auto max-w-full object-contain"
                          >
                            <source
                              src={editingProduct.videoUrl}
                              type={inferVideoMimeType(
                                editingProduct.videoType,
                                editingProduct.videoUrl
                              )}
                            />
                          </video>
                        </div>

                        <div className="md:col-span-7 space-y-3.5">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-[#263B32] mb-1">
                                Video Aspect Ratio
                              </label>
                              <select
                                value={editingProduct.videoAspectRatio || '9:16'}
                                onChange={(e) =>
                                  setEditingProduct({
                                    ...editingProduct,
                                    videoAspectRatio: e.target.value as ProductVideoAspectRatio,
                                  })
                                }
                                className="w-full h-10 px-3 rounded-lg border border-[#E8DDCC] bg-white text-xs font-medium text-[#263B32]"
                              >
                                {ASPECT_RATIO_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-[#263B32] mb-1">
                                Poster / Thumbnail
                              </label>
                              <div className="flex items-center gap-2">
                                {editingProduct.videoThumbnailUrl && (
                                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-[#E8DDCC] shrink-0">
                                    <SafeImage
                                      src={editingProduct.videoThumbnailUrl}
                                      alt="Video thumbnail"
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                )}
                                <label className="flex-1 min-h-[40px] px-3 py-2 rounded-lg border border-[#E8DDCC] bg-white hover:border-[#B69A65] text-xs font-semibold text-[#263B32] cursor-pointer inline-flex items-center justify-center gap-1.5">
                                  <ImageIcon className="w-3.5 h-3.5 text-[#B69A65]" />
                                  <span>
                                    {uploadingThumb
                                      ? 'Uploading...'
                                      : editingProduct.videoThumbnailUrl
                                      ? 'Change Poster'
                                      : 'Upload Poster'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handleVideoThumbUpload}
                                    className="hidden"
                                  />
                                </label>
                                {editingProduct.videoThumbnailUrl && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingProduct({
                                        ...editingProduct,
                                        videoThumbnailUrl: '',
                                      })
                                    }
                                    className="w-10 h-10 rounded-lg border border-[#E8DDCC] bg-white text-[#ba1a1a] flex items-center justify-center"
                                    aria-label="Clear custom video thumbnail"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 pt-1">
                            <label className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-[#B69A65] bg-white text-xs font-semibold text-[#263B32] cursor-pointer hover:bg-[#F8F5EF]">
                              <Upload className="w-3.5 h-3.5 text-[#B69A65]" />
                              <span>{uploadingVideo ? 'Uploading...' : 'Replace Video'}</span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                                onChange={handleVideoUpload}
                                disabled={uploadingVideo}
                                className="hidden"
                              />
                            </label>

                            <button
                              type="button"
                              onClick={handleDeleteProductVideo}
                              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg border border-[#ba1a1a]/30 bg-white text-xs font-semibold text-[#ba1a1a] hover:bg-[#ffdad6]/40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete Video</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-[#263B32]/40 bg-white text-xs font-semibold text-[#263B32] cursor-pointer hover:border-[#B69A65]">
                          <Film className="w-4 h-4 text-[#B69A65]" />
                          <span>
                            {uploadingVideo
                              ? `Uploading (${videoUploadProgress}%)...`
                              : 'Upload Model Wearing Video (.mp4, .webm, .mov)'}
                          </span>
                          <input
                            type="file"
                            accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                            onChange={handleVideoUpload}
                            disabled={uploadingVideo}
                            className="hidden"
                          />
                        </label>
                        <span className="text-[11px] text-[#57534E]">
                          9:16 portrait or 16:9 landscape · max {maxVideoUploadMb} MB
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Gallery Order Controls */}
                  {(() => {
                    const orderedGallery = syncMediaOrder(
                      editingProduct.images || [],
                      editingProduct.videoUrl,
                      editingProduct.mediaOrder
                    );
                    if (orderedGallery.length <= 1) return null;
                    return (
                      <div className="space-y-2">
                        <label className="block text-xs font-semibold text-[#263B32]">
                          Gallery Display Sequence (Arrange Photos &amp; Model Video Order)
                        </label>
                        <div className="flex flex-wrap gap-2.5">
                          {orderedGallery.map((entry, idx) => (
                            <div
                              key={`${entry.type}-${entry.url}-${idx}`}
                              className="bg-white border border-[#E8DDCC] rounded-xl p-2 flex items-center gap-2"
                            >
                              <span className="text-[11px] font-semibold text-[#725B2C] w-4 text-center tabular-nums">
                                {idx + 1}
                              </span>
                              <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0 flex items-center justify-center">
                                {entry.type === 'video' ? (
                                  <Film className="w-4 h-4 text-[#263B32]" />
                                ) : (
                                  <SafeImage
                                    src={entry.url}
                                    alt=""
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <span className="text-[11px] font-medium text-[#263B32]">
                                {entry.type === 'video' ? 'In Motion Video' : 'Photo'}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => moveGalleryItem(idx, -1)}
                                  aria-label="Move earlier in gallery"
                                  className="w-9 h-9 rounded border border-[#E8DDCC] flex items-center justify-center text-[#263B32] disabled:opacity-35"
                                >
                                  <ArrowLeft className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === orderedGallery.length - 1}
                                  onClick={() => moveGalleryItem(idx, 1)}
                                  aria-label="Move later in gallery"
                                  className="w-9 h-9 rounded border border-[#E8DDCC] flex items-center justify-center text-[#263B32] disabled:opacity-35"
                                >
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={uploadingImg || uploadingVideo || uploadingThumb}
                    className="min-h-[42px] px-6 py-2.5 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D] disabled:opacity-50"
                  >
                    Save Product
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null);
                      setMediaFeedback(null);
                    }}
                    className="min-h-[42px] px-5 py-2.5 rounded-lg border border-[#E8DDCC] text-xs font-semibold text-[#57534E]"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.products.map((p) => (
                <div
                  key={p.id}
                  className="bg-white border border-[#E8DDCC] rounded-xl p-4 flex gap-4 items-center"
                >
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-[#F6F3ED] shrink-0">
                    <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                    {p.videoUrl && (
                      <span
                        title="Model Video Attached"
                        className="absolute bottom-1 right-1 w-6 h-6 rounded-full bg-[#263B32]/90 border border-[#B69A65] text-[#B69A65] flex items-center justify-center"
                      >
                        <Film className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] text-[#725B2C] truncate">
                      {p.category}
                      {p.videoUrl ? ' · Video Ready' : ''}
                      {p.isDemoSample ? ' · Demo Sample' : ''}
                    </div>
                    <h3 className="font-serif text-base font-medium text-[#263B32] truncate">
                      {p.name}
                    </h3>
                    <div className="text-xs text-[#57534E] tabular-nums mt-0.5">
                      {formatPKR(p.price)} · Stock: <strong>{p.stock}</strong>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMediaFeedback(null);
                          setEditingProduct({
                            ...p,
                            mediaOrder: syncMediaOrder(p.images, p.videoUrl, p.mediaOrder),
                          });
                        }}
                        className="text-xs font-semibold text-[#263B32] hover:underline py-1"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProduct(p.id)}
                        className="text-xs font-semibold text-[#ba1a1a] hover:underline py-1"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* WHATSAPP LOGS TAB */}
        {data && activeTab === 'whatsapp' && (
          <div className="space-y-4">
            <div className="bg-[#FCF9F3] border border-[#E8DDCC] rounded-xl p-4 sm:p-5 text-xs text-[#57534E] space-y-1.5 break-words">
              <p className="font-semibold text-[#263B32]">
                WhatsApp Business Cloud API Integration (Server-Side)
              </p>
              <p>
                Configure <code className="break-all">WHATSAPP_CLOUD_API_TOKEN</code>,{' '}
                <code className="break-all">WHATSAPP_PHONE_NUMBER_ID</code>, and{' '}
                <code className="break-all">WHATSAPP_BUSINESS_NUMBER</code> in server environment
                variables to dispatch automatic order alerts via Meta Graph API.
              </p>
              <p>
                Current Status:{' '}
                <strong>
                  {data.envStatus.whatsappCloudApiConfigured
                    ? 'Connected and actively sending'
                    : 'Credentials not yet provided — notifications are queued below for one-click retry'}
                </strong>
              </p>
            </div>

            {data.whatsappLogs.length === 0 ? (
              <div className="bg-white border border-[#E8DDCC] rounded-xl p-8 sm:p-10 text-center text-sm text-[#57534E]">
                No WhatsApp notification logs recorded yet. Place a checkout order or click Notify
                WhatsApp on an order to test dispatch.
              </div>
            ) : (
              data.whatsappLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-white border border-[#E8DDCC] rounded-xl p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-serif text-lg font-medium text-[#263B32]">
                        Order #{log.orderNumber}
                      </span>
                      <span className="block sm:inline sm:ml-3 text-xs text-[#57534E] break-all">
                        To: +{log.recipientNumber} · Attempts: {log.attempts} · Status:{' '}
                        <strong className="uppercase text-[#263B32]">{log.status}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => retryWhatsAppLog(log.id)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-[#B69A65] text-xs font-semibold text-[#263B32] hover:bg-[#E8DDCC]/40"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry Send
                    </button>
                  </div>
                  {log.errorMessage && (
                    <p className="text-xs text-[#ba1a1a] break-words">{log.errorMessage}</p>
                  )}
                  <pre className="p-3.5 rounded-lg bg-[#FCF9F3] border border-[#E8DDCC] text-xs text-[#252525] whitespace-pre-wrap break-words overflow-x-auto font-sans leading-relaxed">
                    {log.messageBody}
                  </pre>
                </div>
              ))
            )}
          </div>
        )}

        {/* COUPONS TAB */}
        {data && activeTab === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={createCoupon}
              className="lg:col-span-4 bg-white border border-[#E8DDCC] rounded-xl p-5 sm:p-6 space-y-4"
            >
              <h2 className="font-serif text-xl font-medium text-[#263B32]">Add Discount Code</h2>
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">Code *</label>
                <input
                  type="text"
                  required
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                  placeholder="e.g. EID15"
                  className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm uppercase"
                />
              </div>
              <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#263B32] mb-1">Type</label>
                  <select
                    value={newCouponType}
                    onChange={(e) => setNewCouponType(e.target.value as 'percentage' | 'fixed')}
                    className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed (PKR)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#263B32] mb-1">Value *</label>
                  <input
                    type="number"
                    required
                    value={newCouponValue}
                    onChange={(e) => setNewCouponValue(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Minimum Order (PKR)
                </label>
                <input
                  type="number"
                  value={newCouponMin}
                  onChange={(e) => setNewCouponMin(e.target.value)}
                  className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newCouponDesc}
                  onChange={(e) => setNewCouponDesc(e.target.value)}
                  placeholder="15% Festive Offer"
                  className="w-full h-11 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                />
              </div>
              <button
                type="submit"
                className="w-full h-11 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
              >
                Create Code
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {data.discountCodes.map((c) => (
                <div
                  key={c.id}
                  className="bg-white border border-[#E8DDCC] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="font-serif text-lg font-medium text-[#263B32]">
                      {c.code}{' '}
                      <span className="text-xs font-sans text-[#725B2C]">
                        ({c.type === 'percentage' ? `${c.value}% off` : `${formatPKR(c.value)} off`})
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] break-words">
                      {c.description} · Min: {formatPKR(c.minOrderAmount)} · Used {c.usageCount}x
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => toggleCoupon(c)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold border ${
                        c.active
                          ? 'bg-[#263B32] text-white border-[#263B32]'
                          : 'bg-[#FCF9F3] text-[#57534E] border-[#E8DDCC]'
                      }`}
                    >
                      {c.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCoupon(c.id)}
                      className="min-h-[38px] px-2 text-xs text-[#ba1a1a] hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* RETURNS TAB */}
        {data && activeTab === 'returns' && (
          <div className="space-y-4">
            {data.returnRequests.length === 0 ? (
              <div className="bg-white border border-[#E8DDCC] rounded-xl p-8 sm:p-10 text-center text-sm text-[#57534E]">
                No 14-day return or exchange requests submitted yet.
              </div>
            ) : (
              data.returnRequests.map((ret) => (
                <div
                  key={ret.id}
                  className="bg-white border border-[#E8DDCC] rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="font-serif text-lg font-medium text-[#263B32]">
                      Order #{ret.orderNumber} — {ret.customerName}
                    </div>
                    <p className="text-xs text-[#57534E] break-words">
                      Phone: {ret.phone} · Resolution: <strong className="uppercase">{ret.resolutionType}</strong> · Item: {ret.itemDetails}
                    </p>
                    <p className="text-xs text-[#252525] break-words">Reason: {ret.reason}</p>
                  </div>
                  <select
                    value={ret.status}
                    onChange={(e) =>
                      updateReturnStatus(ret.id, e.target.value as ReturnRequest['status'])
                    }
                    className="h-10 px-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs font-semibold text-[#263B32]"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="completed">Completed</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              ))
            )}
          </div>
        )}

        {/* SETTINGS TAB */}
        {data && settingsDraft && activeTab === 'settings' && (
          <form
            onSubmit={saveSettings}
            className="bg-white border border-[#E8DDCC] rounded-2xl p-5 sm:p-8 space-y-6 max-w-4xl"
          >
            <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#263B32]">
              Configurable Storefront &amp; Checkout Settings
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  WhatsApp Business Number (with country code)
                </label>
                <input
                  type="text"
                  value={settingsDraft.whatsappBusinessNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappBusinessNumber: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Display Support Phone
                </label>
                <input
                  type="text"
                  value={settingsDraft.supportPhoneDisplay}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, supportPhoneDisplay: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Free Shipping Threshold (PKR)
                </label>
                <input
                  type="number"
                  value={settingsDraft.freeShippingThreshold}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      freeShippingThreshold: Number(e.target.value),
                    })
                  }
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Standard Shipping Fee (PKR)
                </label>
                <input
                  type="number"
                  value={settingsDraft.shippingFee}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, shippingFee: Number(e.target.value) })
                  }
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Estimated Delivery Copy
                </label>
                <input
                  type="text"
                  value={settingsDraft.estimatedDeliveryText}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, estimatedDeliveryText: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263B32] mb-2">
                Enabled Payment Methods
              </label>
              <div className="flex flex-wrap gap-4 text-xs">
                {(['cod', 'bank_transfer', 'jazzcash', 'easypaisa'] as PaymentMethod[]).map((m) => (
                  <label key={m} className="inline-flex items-center gap-2 min-h-[36px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settingsDraft.enabledPaymentMethods.includes(m)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...settingsDraft.enabledPaymentMethods, m]
                          : settingsDraft.enabledPaymentMethods.filter((x) => x !== m);
                        setSettingsDraft({ ...settingsDraft, enabledPaymentMethods: next });
                      }}
                      className="accent-[#263B32] w-4 h-4"
                    />
                    <span className="uppercase font-medium">{m.replace('_', ' ')}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Bank Transfer Instructions
                </label>
                <textarea
                  rows={2}
                  value={settingsDraft.bankTransferInstructions}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      bankTransferInstructions: e.target.value,
                    })
                  }
                  className="w-full p-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  JazzCash Instructions
                </label>
                <textarea
                  rows={2}
                  value={settingsDraft.jazzCashInstructions}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, jazzCashInstructions: e.target.value })
                  }
                  className="w-full p-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#263B32] mb-1">
                  Easypaisa Instructions
                </label>
                <textarea
                  rows={2}
                  value={settingsDraft.easypaisaInstructions}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, easypaisaInstructions: e.target.value })
                  }
                  className="w-full p-3 rounded-lg border border-[#E8DDCC] bg-[#FCF9F3] text-base sm:text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-lg bg-[#263B32] text-white text-xs font-semibold hover:bg-[#10251D]"
            >
              <CheckCircle2 className="w-4 h-4 text-[#B69A65]" />
              Save Storefront Settings
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
