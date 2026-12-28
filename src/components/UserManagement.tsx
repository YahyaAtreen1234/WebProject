'use client';

import { useEffect, useState } from 'react';

const ROLES = [
  { value: 'admin', label: 'Admin — Full access' },
  { value: 'manager', label: 'Manager' },
  { value: 'staff', label: 'Staff' },
  { value: 'viewer', label: 'Viewer — Read only' },
  { value: 'customer', label: 'Customer' },
] as const;

type UserRole = (typeof ROLES)[number]['value'];

interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: string;
  createdAt: string;
}

interface UsersResponse {
  users: User[];
  total: number;
  truncated: boolean;
}

export default function UserManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [draftRoles, setDraftRoles] = useState<Record<string, UserRole>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [total, setTotal] = useState(0);
  const [truncated, setTruncated] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setLoading(true);
      setError('');

      try {
        const token = localStorage.getItem('adminToken');
        if (!token) throw new Error('Your admin session has expired. Please sign in again.');

        const response = await fetch(`/api/admin/users?search=${encodeURIComponent(search)}`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const data = (await response.json()) as UsersResponse & { error?: string };

        if (!response.ok) throw new Error(data.error || 'Unable to load users.');

        setUsers(data.users);
        setDraftRoles(
          data.users.reduce<Record<string, UserRole>>((roles, user) => {
            roles[user.id] = user.role;
            return roles;
          }, {})
        );
        setTotal(data.total);
        setTruncated(data.truncated);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(loadError instanceof Error ? loadError.message : 'Unable to load users.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [search]);

  const saveRole = async (user: User) => {
    const role = draftRoles[user.id];
    if (!role || role === user.role) return;

    setSavingId(user.id);
    setError('');
    setNotice('');

    try {
      const token = localStorage.getItem('adminToken');
      if (!token) throw new Error('Your admin session has expired. Please sign in again.');

      const response = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ userId: user.id, role }),
      });
      const data = (await response.json()) as { user?: User; error?: string };

      if (!response.ok || !data.user) {
        throw new Error(data.error || 'Unable to update user role.');
      }

      const updatedUser = data.user;
      setUsers((current) => current.map((item) => (item.id === user.id ? updatedUser : item)));
      setDraftRoles((current) => ({ ...current, [user.id]: updatedUser.role }));
      setNotice(`Updated ${updatedUser.name || updatedUser.email} to ${role}.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to update user role.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-midnight-950 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="mb-2 text-3xl font-bold text-white">User Management</h1>
          <p className="text-midnight-300">
            Assign access to existing accounts. Admins can manage the full store.
          </p>
        </div>

        <section className="card-glass rounded-2xl border border-sapphire-500/20 p-5 sm:p-8">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-white">Accounts</h2>
              <p className="mt-1 text-sm text-midnight-400">
                {total} account{total === 1 ? '' : 's'}
                {truncated ? ' (showing the newest 100; search to find others)' : ''}
              </p>
            </div>
            <label className="sr-only" htmlFor="user-search">Search users</label>
            <input
              id="user-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name or email"
              className="min-h-12 w-full touch-manipulation rounded-lg border border-sapphire-500/30 bg-midnight-800 px-4 text-white placeholder-midnight-400 focus:border-sapphire-400 focus:outline-none sm:max-w-sm"
            />
          </div>

          {error && (
            <p role="alert" className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mb-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">
              {notice}
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="border-b border-sapphire-500/20 text-sm text-midnight-300">
                  <th className="px-3 py-3 font-semibold">Name</th>
                  <th className="px-3 py-3 font-semibold">Email</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Role</th>
                  <th className="px-3 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id} className="border-b border-midnight-700">
                    <td className="px-3 py-4 font-medium text-white">{user.name}</td>
                    <td className="px-3 py-4 text-sm text-midnight-300">{user.email}</td>
                    <td className="px-3 py-4 text-sm capitalize text-midnight-300">{user.status}</td>
                    <td className="px-3 py-4">
                      <label className="sr-only" htmlFor={`role-${user.id}`}>Role for {user.email}</label>
                      <select
                        id={`role-${user.id}`}
                        value={draftRoles[user.id] ?? user.role}
                        onChange={(event) => {
                          setNotice('');
                          setDraftRoles((current) => ({
                            ...current,
                            [user.id]: event.target.value as UserRole,
                          }));
                        }}
                        className="min-h-11 touch-manipulation rounded-lg border border-sapphire-500/30 bg-midnight-800 px-3 text-sm text-white focus:border-sapphire-400 focus:outline-none"
                      >
                        {(user.role === 'admin' ? ROLES.filter((role) => role.value === 'admin') : ROLES).map((role) => (
                          <option key={role.value} value={role.value}>{role.label}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-4">
                      <button
                        type="button"
                        onClick={() => saveRole(user)}
                        disabled={savingId === user.id || draftRoles[user.id] === user.role}
                        className="min-h-11 rounded-lg bg-sapphire-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-sapphire-700 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {savingId === user.id ? 'Saving…' : 'Save role'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {loading && <p className="py-8 text-center text-midnight-300">Loading accounts…</p>}
          {!loading && users.length === 0 && (
            <p className="py-8 text-center text-midnight-300">No accounts found.</p>
          )}
        </section>
      </div>
    </div>
  );
}
