'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  clearStoredUserAuth,
  getStoredUserInfo,
  getStoredUserToken,
  notifyUserAuthChanged,
} from '@/lib/clientAuth';

type DashboardTab = 'overview' | 'orders' | 'shipments' | 'addresses' | 'payments' | 'settings';

interface AccountUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  profileImage: string | null;
  emailVerified: boolean;
  createdAt: string;
}

interface OrderItem {
  id: string;
  title: string;
  quantity: number;
  price: number;
}

interface Delivery {
  trackingNumber: string;
  carrier: string;
  status: string;
  estimatedDelivery: string | null;
}

interface Order {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
  delivery: Delivery | null;
}

interface Address {
  id: string;
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string | null;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface PaymentMethod {
  id: string;
  type: string;
  last4: string | null;
  cardholderName: string | null;
  paypalEmail: string | null;
  bankName: string | null;
  isDefault: boolean;
}

interface DashboardData {
  user: AccountUser;
  orders: Order[];
  addresses: Address[];
  paymentMethods: PaymentMethod[];
}

interface AddressForm {
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

const tabs: Array<{ id: DashboardTab; label: string; icon: string }> = [
  { id: 'overview', label: 'Dashboard', icon: '📊' },
  { id: 'orders', label: 'My Orders', icon: '📦' },
  { id: 'shipments', label: 'Shipments', icon: '🚚' },
  { id: 'addresses', label: 'Addresses', icon: '📍' },
  { id: 'payments', label: 'Payments', icon: '💳' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

const emptyAddress: AddressForm = {
  name: '',
  phone: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
  isDefault: false,
};

function isDashboardTab(value: string | null): value is DashboardTab {
  return tabs.some((tab) => tab.id === value);
}

function formatDate(value: string | null) {
  if (!value) return 'Not available';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Not available'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date);
}

function formatMoney(value: number) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD' }).format(value);
}

function statusStyle(status: string) {
  const value = status.toLowerCase();
  if (['delivered', 'succeeded', 'completed', 'paid'].includes(value)) {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/20';
  }
  if (['failed', 'cancelled', 'refunded'].includes(value)) {
    return 'bg-rose-500/15 text-rose-300 border-rose-500/20';
  }
  if (['shipped', 'in_transit', 'in transit', 'confirmed'].includes(value)) {
    return 'bg-sky-500/15 text-sky-300 border-sky-500/20';
  }
  return 'bg-amber-500/15 text-amber-200 border-amber-500/20';
}

function addressFormFromAddress(address: Address): AddressForm {
  return {
    name: address.name,
    phone: address.phone,
    addressLine1: address.addressLine1,
    addressLine2: address.addressLine2 || '',
    city: address.city,
    state: address.state || '',
    postalCode: address.postalCode,
    country: address.country,
    isDefault: address.isDefault,
  };
}

export default function UserPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab: DashboardTab = isDashboardTab(tabParam) ? tabParam : 'overview';

  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [addressForm, setAddressForm] = useState<AddressForm>(emptyAddress);
  const [savingAddress, setSavingAddress] = useState(false);

  const loadDashboard = useCallback(async () => {
    const token = getStoredUserToken();
    if (!token) {
      router.replace('/user/login');
      return;
    }

    setLoading(true);
    setPageError('');
    try {
      const response = await fetch('/api/user/dashboard', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (response.status === 401) {
        clearStoredUserAuth();
        router.replace('/user/login');
        return;
      }

      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.error || 'Unable to load your account.');
      }

      const data = result as DashboardData;
      setDashboard(data);
      setProfileName(data.user.name);
      setProfilePhone(data.user.phone || '');
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Unable to load your account.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const totalSpent = useMemo(
    () =>
      dashboard?.orders
        .filter((order) => ['succeeded', 'completed'].includes(order.paymentStatus.toLowerCase()))
        .reduce((sum, order) => sum + order.totalAmount, 0) || 0,
    [dashboard?.orders]
  );

  const activeShipments =
    dashboard?.orders.filter(
      (order) =>
        order.delivery &&
        !['delivered', 'cancelled'].includes(order.delivery.status.toLowerCase())
    ) || [];

  const request = async (url: string, method: string, body?: unknown) => {
    const token = getStoredUserToken();
    if (!token) {
      clearStoredUserAuth();
      router.replace('/user/login');
      throw new Error('Please sign in again to continue.');
    }

    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    const result = await response.json();
    if (response.status === 401) {
      clearStoredUserAuth();
      router.replace('/user/login');
    }
    if (!response.ok) {
      throw new Error(result.error || 'Your request could not be completed.');
    }
    return result;
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback('');
    setSavingProfile(true);
    try {
      const result = await request('/api/user/profile', 'PATCH', {
        name: profileName,
        phone: profilePhone,
      });
      setDashboard((current) => current ? { ...current, user: result.user } : current);
      const storedInfo = getStoredUserInfo();
      if (storedInfo) {
        try {
          localStorage.setItem('userInfo', JSON.stringify({ ...storedInfo, name: result.user.name }));
        } catch (error) {
          console.error('[user/dashboard] Failed to update cached account name:', error);
        }
      }
      notifyUserAuthChanged();
      setFeedback('Your profile has been updated.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to update your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback('');
    if (newPassword !== confirmPassword) {
      setFeedback('The new passwords do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await request('/api/user/profile', 'PATCH', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setFeedback('Your password has been changed.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to change your password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const openNewAddressForm = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...emptyAddress,
      name: dashboard?.user.name || '',
      phone: dashboard?.user.phone || '',
      isDefault: !dashboard?.addresses.length,
    });
    setAddressFormOpen(true);
    setFeedback('');
  };

  const openEditAddressForm = (address: Address) => {
    setEditingAddressId(address.id);
    setAddressForm(addressFormFromAddress(address));
    setAddressFormOpen(true);
    setFeedback('');
  };

  const saveAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingAddress(true);
    setFeedback('');
    try {
      await request(
        editingAddressId
          ? `/api/delivery-addresses/${editingAddressId}`
          : '/api/delivery-addresses',
        editingAddressId ? 'PATCH' : 'POST',
        addressForm
      );
      setAddressFormOpen(false);
      setEditingAddressId(null);
      await loadDashboard();
      setFeedback(editingAddressId ? 'Address updated.' : 'Address added.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to save the address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const deleteAddress = async (address: Address) => {
    if (!window.confirm(`Remove the address for ${address.name}?`)) return;
    setFeedback('');
    try {
      await request(`/api/delivery-addresses/${address.id}`, 'DELETE');
      await loadDashboard();
      setFeedback('Address removed.');
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Unable to remove the address.');
    }
  };

  const signOut = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('[user/dashboard] Sign-out request failed:', error);
    } finally {
      clearStoredUserAuth();
      router.replace('/');
    }
  };

  const goToTab = (tab: DashboardTab) => {
    router.push(`/user/dashboard?tab=${tab}`, { scroll: false });
  };

  if (loading) {
    return (
      <div className="min-h-[65vh] px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-7xl animate-pulse space-y-6">
          <div className="h-32 rounded-2xl bg-midnight-800" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((item) => <div key={item} className="h-28 rounded-xl bg-midnight-800" />)}
          </div>
          <div className="h-72 rounded-2xl bg-midnight-800" />
        </div>
      </div>
    );
  }

  if (pageError && !dashboard) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="rounded-2xl border border-rose-500/30 bg-midnight-900 p-8">
          <h1 className="text-2xl font-bold text-white">Your account could not be loaded</h1>
          <p className="mt-3 text-midnight-300">{pageError}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="mt-6 rounded-lg bg-sapphire-600 px-5 py-3 font-semibold text-white hover:bg-sapphire-500"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  if (!dashboard) return null;

  const { user, orders, addresses, paymentMethods } = dashboard;
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || user.email[0]?.toUpperCase() || 'U';

  return (
    <div className="min-h-[70vh] bg-gradient-to-br from-midnight-950 via-midnight-900 to-sapphire-950/30 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <section className="relative overflow-hidden rounded-3xl border border-sapphire-400/20 bg-gradient-to-r from-midnight-900 via-sapphire-950/70 to-midnight-900 p-6 shadow-2xl sm:p-8">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-sapphire-500/10 blur-3xl" />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-gold-300/40 bg-gradient-to-br from-sapphire-500 to-amethyst-600 text-xl font-bold text-white shadow-lg sm:h-20 sm:w-20 sm:text-2xl">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-gold-300">Customer account</p>
                <h1 className="mt-1 break-words text-2xl font-bold text-white sm:text-3xl">
                  Welcome, {user.name.trim() || 'Customer'}
                </h1>
                <p className="mt-1 break-all text-sm text-midnight-300">{user.email}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="rounded-lg border border-sapphire-300/30 px-4 py-2.5 text-sm font-semibold text-sapphire-100 transition hover:bg-sapphire-500/15"
              >
                Continue shopping
              </Link>
              <button
                type="button"
                onClick={signOut}
                className="rounded-lg border border-rose-400/30 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-200 transition hover:bg-rose-500/20"
              >
                Sign out
              </button>
            </div>
          </div>
        </section>

        {pageError && (
          <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {pageError}
          </div>
        )}
        {feedback && (
          <div role="status" className="rounded-xl border border-sapphire-400/30 bg-sapphire-500/10 px-4 py-3 text-sm text-sapphire-100">
            {feedback}
          </div>
        )}

        {activeTab === 'overview' && (
          <section className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Orders" value={orders.length.toString()} detail="All orders on this account" icon="📦" />
              <StatCard label="Amount paid" value={formatMoney(totalSpent)} detail="Confirmed payments only" icon="💎" />
              <StatCard label="Active shipments" value={activeShipments.length.toString()} detail="Orders currently in delivery" icon="🚚" />
              <StatCard label="Member since" value={formatDate(user.createdAt)} detail={user.emailVerified ? 'Email verified' : 'Email not verified'} icon="✨" />
            </div>

            <section className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5 sm:p-7">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">Recent orders</h2>
                  <p className="mt-1 text-sm text-midnight-400">Track purchases and check their current status.</p>
                </div>
                <button
                  type="button"
                  onClick={() => goToTab('orders')}
                  className="text-sm font-semibold text-sapphire-300 hover:text-white"
                >
                  View all orders →
                </button>
              </div>
              {orders.length ? (
                <div className="divide-y divide-sapphire-500/10">
                  {orders.slice(0, 4).map((order) => <OrderRow key={order.id} order={order} />)}
                </div>
              ) : (
                <EmptyState
                  icon="🛍️"
                  title="Your first order is waiting"
                  text="When you place an order, its status and tracking details will appear here."
                  action={<Link href="/shop" className="font-semibold text-sapphire-300 hover:text-white">Explore the shop →</Link>}
                />
              )}
            </section>

            <div className="grid gap-4 md:grid-cols-2">
              <section className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-bold text-white">Default delivery address</h2>
                  <button type="button" onClick={() => goToTab('addresses')} className="text-sm font-semibold text-sapphire-300 hover:text-white">
                    Manage
                  </button>
                </div>
                {addresses.find((address) => address.isDefault) ? (
                  <AddressSummary address={addresses.find((address) => address.isDefault)!} />
                ) : (
                  <p className="mt-4 text-sm text-midnight-400">No saved address yet. Add one for a quicker checkout.</p>
                )}
              </section>
              <section className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5">
                <h2 className="font-bold text-white">Account details</h2>
                <p className="mt-2 text-sm text-midnight-300">{user.phone || 'Add a phone number to your profile.'}</p>
                <p className="mt-1 text-sm text-midnight-400">Member since {formatDate(user.createdAt)}</p>
                <button type="button" onClick={() => goToTab('settings')} className="mt-4 text-sm font-semibold text-sapphire-300 hover:text-white">
                  Update profile →
                </button>
              </section>
            </div>
          </section>
        )}

        {activeTab === 'orders' && (
          <section className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5 sm:p-7">
            <div className="mb-5">
              <h2 className="text-2xl font-bold text-white">My orders</h2>
              <p className="mt-1 text-sm text-midnight-400">Order history for {user.email}</p>
            </div>
            {orders.length ? (
              <div className="divide-y divide-sapphire-500/10">
                {orders.map((order) => <OrderRow key={order.id} order={order} detailed />)}
              </div>
            ) : (
              <EmptyState icon="📦" title="No orders yet" text="Your orders will show here as soon as you check out." action={<Link href="/shop" className="font-semibold text-sapphire-300 hover:text-white">Shop gemstones →</Link>} />
            )}
          </section>
        )}

        {activeTab === 'shipments' && (
          <section className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5 sm:p-7">
            <h2 className="text-2xl font-bold text-white">Shipments</h2>
            <p className="mt-1 text-sm text-midnight-400">Tracking information appears when your order ships.</p>
            {orders.some((order) => order.delivery) ? (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {orders.filter((order) => order.delivery).map((order) => (
                  <div key={order.id} className="rounded-xl border border-sapphire-500/15 bg-midnight-950/70 p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-white">{order.orderNumber}</p>
                        <p className="mt-1 text-sm text-midnight-400">{order.delivery?.carrier || 'Carrier pending'}</p>
                      </div>
                      <StatusBadge status={order.delivery?.status || 'pending'} />
                    </div>
                    <p className="mt-4 text-sm text-midnight-300">
                      Tracking: <span className="font-mono text-sapphire-200">{order.delivery?.trackingNumber}</span>
                    </p>
                    <p className="mt-1 text-sm text-midnight-400">
                      Estimated delivery: {formatDate(order.delivery?.estimatedDelivery || null)}
                    </p>
                    <Link href={`/orders/${order.orderNumber}`} className="mt-4 inline-block text-sm font-semibold text-sapphire-300 hover:text-white">
                      View order →
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon="🚚" title="No shipments to track" text="Tracking details will appear here once a delivery is arranged." />
            )}
          </section>
        )}

        {activeTab === 'addresses' && (
          <section className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5 sm:p-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">Saved addresses</h2>
                <p className="mt-1 text-sm text-midnight-400">Only you can view and update these delivery addresses.</p>
              </div>
              {!addressFormOpen && (
                <button type="button" onClick={openNewAddressForm} className="rounded-lg bg-sapphire-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sapphire-500">
                  + Add address
                </button>
              )}
            </div>

            {addressFormOpen && (
              <form onSubmit={saveAddress} className="mb-6 grid gap-4 rounded-xl border border-sapphire-400/20 bg-midnight-950/70 p-4 sm:grid-cols-2 sm:p-6">
                <h3 className="text-lg font-semibold text-white sm:col-span-2">{editingAddressId ? 'Edit address' : 'Add a delivery address'}</h3>
                <AddressInput label="Recipient name" value={addressForm.name} onChange={(value) => setAddressForm({ ...addressForm, name: value })} required />
                <AddressInput label="Phone" value={addressForm.phone} onChange={(value) => setAddressForm({ ...addressForm, phone: value })} type="tel" />
                <AddressInput label="Street address" value={addressForm.addressLine1} onChange={(value) => setAddressForm({ ...addressForm, addressLine1: value })} required />
                <AddressInput label="Apartment, suite, etc. (optional)" value={addressForm.addressLine2} onChange={(value) => setAddressForm({ ...addressForm, addressLine2: value })} />
                <AddressInput label="City" value={addressForm.city} onChange={(value) => setAddressForm({ ...addressForm, city: value })} required />
                <AddressInput label="State / region" value={addressForm.state} onChange={(value) => setAddressForm({ ...addressForm, state: value })} />
                <AddressInput label="Postal code" value={addressForm.postalCode} onChange={(value) => setAddressForm({ ...addressForm, postalCode: value })} required />
                <AddressInput label="Country" value={addressForm.country} onChange={(value) => setAddressForm({ ...addressForm, country: value })} required />
                <label className="flex items-center gap-3 text-sm text-midnight-200 sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={addressForm.isDefault}
                    onChange={(event) => setAddressForm({ ...addressForm, isDefault: event.target.checked })}
                    className="h-4 w-4 accent-sapphire-500"
                  />
                  Make this my default delivery address
                </label>
                <div className="flex flex-wrap gap-3 sm:col-span-2">
                  <button type="submit" disabled={savingAddress} className="rounded-lg bg-sapphire-600 px-5 py-2.5 font-semibold text-white hover:bg-sapphire-500 disabled:opacity-60">
                    {savingAddress ? 'Saving…' : 'Save address'}
                  </button>
                  <button type="button" onClick={() => setAddressFormOpen(false)} className="rounded-lg border border-midnight-600 px-5 py-2.5 font-semibold text-midnight-200 hover:bg-midnight-800">
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {addresses.length ? (
              <div className="grid gap-4 md:grid-cols-2">
                {addresses.map((address) => (
                  <article key={address.id} className="rounded-xl border border-sapphire-500/15 bg-midnight-950/60 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-semibold text-white">{address.name}</h3>
                        {address.isDefault && <span className="mt-2 inline-flex rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-300">Default</span>}
                      </div>
                      <div className="flex gap-3 text-sm">
                        <button type="button" onClick={() => openEditAddressForm(address)} className="font-semibold text-sapphire-300 hover:text-white">Edit</button>
                        <button type="button" onClick={() => void deleteAddress(address)} className="font-semibold text-rose-300 hover:text-white">Remove</button>
                      </div>
                    </div>
                    <AddressSummary address={address} />
                    {!address.isDefault && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAddressId(address.id);
                          setAddressForm({ ...addressFormFromAddress(address), isDefault: true });
                          setAddressFormOpen(true);
                        }}
                        className="mt-4 text-sm font-semibold text-sapphire-300 hover:text-white"
                      >
                        Make default
                      </button>
                    )}
                  </article>
                ))}
              </div>
            ) : !addressFormOpen ? (
              <EmptyState icon="📍" title="No saved addresses" text="Add a delivery address to make future checkouts easier." />
            ) : null}
          </section>
        )}

        {activeTab === 'payments' && (
          <section className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5 sm:p-7">
            <h2 className="text-2xl font-bold text-white">Payment methods</h2>
            <p className="mt-1 text-sm text-midnight-400">Your saved payment options are shown here. Full card numbers are never displayed.</p>
            {paymentMethods.length ? (
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                {paymentMethods.map((method) => (
                  <div key={method.id} className="rounded-xl border border-sapphire-500/15 bg-midnight-950/60 p-5">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-semibold capitalize text-white">{method.type.replaceAll('_', ' ')}</h3>
                      {method.isDefault && <StatusBadge status="default" />}
                    </div>
                    <p className="mt-3 text-sm text-midnight-300">
                      {method.last4 ? `•••• ${method.last4}` : method.paypalEmail || method.bankName || method.cardholderName || 'Saved payment method'}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon="💳"
                title="No saved payment methods"
                text="Choose an available payment provider during checkout. Card and wallet payments are handled securely by the payment provider."
                action={<Link href="/shop" className="font-semibold text-sapphire-300 hover:text-white">Continue shopping →</Link>}
              />
            )}
          </section>
        )}

        {activeTab === 'settings' && (
          <section className="grid gap-6 lg:grid-cols-2">
            <form onSubmit={saveProfile} className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5 sm:p-7">
              <h2 className="text-xl font-bold text-white">Personal information</h2>
              <p className="mb-5 mt-1 text-sm text-midnight-400">Update the name and phone number shown on your account.</p>
              <div className="space-y-4">
                <FormField label="Full name">
                  <input required maxLength={100} value={profileName} onChange={(event) => setProfileName(event.target.value)} className={inputClassName} />
                </FormField>
                <FormField label="Email address">
                  <input type="email" value={user.email} readOnly className={`${inputClassName} cursor-not-allowed opacity-70`} />
                  <span className="mt-1 block text-xs text-midnight-500">Contact support to change your account email.</span>
                </FormField>
                <FormField label="Phone number">
                  <input type="tel" maxLength={40} value={profilePhone} onChange={(event) => setProfilePhone(event.target.value)} className={inputClassName} />
                </FormField>
                <button type="submit" disabled={savingProfile} className="w-full rounded-lg bg-sapphire-600 px-5 py-3 font-semibold text-white transition hover:bg-sapphire-500 disabled:opacity-60">
                  {savingProfile ? 'Saving changes…' : 'Save changes'}
                </button>
              </div>
            </form>

            <form onSubmit={changePassword} className="rounded-2xl border border-sapphire-500/20 bg-midnight-900/80 p-5 sm:p-7">
              <h2 className="text-xl font-bold text-white">Change password</h2>
              <p className="mb-5 mt-1 text-sm text-midnight-400">Confirm your current password before choosing a new one.</p>
              <div className="space-y-4">
                <FormField label="Current password">
                  <PasswordInput
                    label="current password"
                    autoComplete="current-password"
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                  />
                </FormField>
                <FormField label="New password">
                  <PasswordInput
                    label="new password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                  />
                  <span className="mt-1 block text-xs text-midnight-500">At least 8 characters, including upper/lowercase, a number, and a special character.</span>
                </FormField>
                <FormField label="Confirm new password">
                  <PasswordInput
                    label="confirm password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                  />
                </FormField>
                <button type="submit" disabled={savingPassword} className="w-full rounded-lg border border-sapphire-400/30 bg-sapphire-500/10 px-5 py-3 font-semibold text-sapphire-100 transition hover:bg-sapphire-500/20 disabled:opacity-60">
                  {savingPassword ? 'Updating password…' : 'Update password'}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  );
}

const inputClassName = 'w-full rounded-lg border border-sapphire-500/20 bg-midnight-950 px-3.5 py-3 text-sm text-white outline-none transition focus:border-sapphire-400';

function PasswordInput({
  label,
  autoComplete,
  value,
  onChange,
}: {
  label: string;
  autoComplete: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        required
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        value={value}
        onChange={onChange}
        className={`${inputClassName} pr-12`}
      />
      <button
        type="button"
        aria-label={`${visible ? 'Hide' : 'Show'} ${label}`}
        aria-pressed={visible}
        onClick={() => setVisible((current) => !current)}
        className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-midnight-400 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-sapphire-400"
      >
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="m3 3 18 18" />}
        </svg>
      </button>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium text-midnight-200">
      {label}
      <div className="mt-2">{children}</div>
    </label>
  );
}

function AddressInput({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium text-midnight-200">
      {label}
      <input
        type={type}
        value={value}
        required={required}
        maxLength={120}
        onChange={(event) => onChange(event.target.value)}
        className={`mt-2 ${inputClassName}`}
      />
    </label>
  );
}

function StatCard({ label, value, detail, icon }: { label: string; value: string; detail: string; icon: string }) {
  return (
    <div className="rounded-2xl border border-sapphire-500/15 bg-midnight-900/80 p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-midnight-400">{label}</p>
          <p className="mt-2 break-words text-2xl font-bold text-white">{value}</p>
        </div>
        <span aria-hidden="true" className="text-2xl">{icon}</span>
      </div>
      <p className="mt-2 text-xs text-midnight-500">{detail}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold capitalize ${statusStyle(status)}`}>
      {status.replaceAll('_', ' ')}
    </span>
  );
}

function OrderRow({ order, detailed = false }: { order: Order; detailed?: boolean }) {
  return (
    <article className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <Link href={`/orders/${order.orderNumber}`} className="font-semibold text-white hover:text-sapphire-200">
            {order.orderNumber}
          </Link>
          <p className="mt-1 text-sm text-midnight-400">
            {formatDate(order.createdAt)} · {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
          </p>
          {detailed && (
            <p className="mt-2 text-sm text-midnight-300">
              {order.items.map((item) => `${item.title} × ${item.quantity}`).join(', ')}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <div className="text-left sm:text-right">
            <p className="font-bold text-white">{formatMoney(order.totalAmount)}</p>
            <p className="mt-1 text-xs capitalize text-midnight-400">
              Payment: {order.paymentStatus.replaceAll('_', ' ')}
            </p>
          </div>
          <StatusBadge status={order.status} />
        </div>
      </div>
      {order.delivery && (
        <p className="mt-3 text-xs text-midnight-400">
          Tracking: <span className="font-mono text-sapphire-200">{order.delivery.trackingNumber}</span>
        </p>
      )}
    </article>
  );
}

function AddressSummary({ address }: { address: Address }) {
  return (
    <address className="mt-3 not-italic text-sm leading-6 text-midnight-300">
      {address.phone && <span className="block">{address.phone}</span>}
      <span className="block">{address.addressLine1}{address.addressLine2 ? `, ${address.addressLine2}` : ''}</span>
      <span className="block">
        {[address.city, address.state, address.postalCode].filter(Boolean).join(', ')}
      </span>
      <span className="block">{address.country}</span>
    </address>
  );
}

function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: string;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-sapphire-500/20 bg-midnight-950/40 px-5 py-10 text-center">
      <span aria-hidden="true" className="text-4xl">{icon}</span>
      <h3 className="mt-3 font-semibold text-white">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-midnight-400">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
