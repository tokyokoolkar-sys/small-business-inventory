"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import type { InventoryItem } from "@/lib/types";

type LoadState = "loading" | "ready" | "login" | "error";

export default function Home() {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<string | null>(null);

  const loadInventory = useCallback(async () => {
    setState("loading");
    try {
      const response = await fetch("/api/inventory", { cache: "no-store" });
      if (response.status === 401) return setState("login");
      if (!response.ok) throw new Error("Could not load inventory.");
      const result = await response.json();
      setItems(result.items);
      setState("ready");
    } catch {
      setMessage(
        "We couldn't reach the inventory database. Check your connection and try again.",
      );
      setState("error");
    }
  }, []);

  useEffect(() => {
    loadInventory();
  }, [loadInventory]);

  async function login(event: FormEvent) {
    event.preventDefault();
    setMessage("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      setMessage(result.error || "Unable to sign in.");
      return;
    }
    setPassword("");
    await loadInventory();
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setItems([]);
    setState("login");
  }

  async function adjust(item: InventoryItem, delta: number) {
    const pendingKey = `${item.item_key}:${delta}`;
    setPending(pendingKey);
    setMessage("");
    const response = await fetch("/api/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemKey: item.item_key, delta }),
    });
    if (response.status === 401) {
      setState("login");
      setPending(null);
      return;
    }
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      setMessage(result.error || "The inventory could not be updated.");
      setPending(null);
      return;
    }
    const result = await response.json();
    setItems((current) =>
      current.map((entry) =>
        entry.item_key === item.item_key ? result.item : entry,
      ),
    );
    setPending(null);
  }

  const grouped = useMemo(
    () => ({
      Pins: items.filter((item) => item.category === "Pins"),
      Shirts: items.filter((item) => item.category === "Shirts"),
      Guidebooks: items.filter((item) => item.category === "Guidebooks"),
    }),
    [items],
  );

  const totals = useMemo(() => {
    const sum = (category: InventoryItem["category"]) =>
      items
        .filter((item) => item.category === category)
        .reduce((total, item) => total + item.stock, 0);
    return {
      Pins: sum("Pins"),
      Shirts: sum("Shirts"),
      Guidebooks: sum("Guidebooks"),
    };
  }, [items]);

  if (state === "loading") {
    return (
      <main className="center-screen">
        <div className="loader" aria-label="Loading" />
      </main>
    );
  }

  if (state === "login") {
    return (
      <main className="login-shell">
        <section className="login-card">
          <div className="brand-mark">S</div>
          <p className="eyebrow">STOCKROOM</p>
          <h1>Inventory, kept simple.</h1>
          <p className="muted">
            Enter the shared password to update your business inventory.
          </p>
          <form onSubmit={login}>
            <label htmlFor="password">Access password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              autoFocus
            />
            {message && (
              <p className="form-error" role="alert">
                {message}
              </p>
            )}
            <button className="primary-button" type="submit">
              Open inventory
            </button>
          </form>
        </section>
      </main>
    );
  }

  if (state === "error") {
    return (
      <main className="center-screen">
        <section className="error-card">
          <h1>Connection problem</h1>
          <p>{message}</p>
          <button className="primary-button" onClick={loadInventory}>
            Try again
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">STOCKROOM</p>
          <h1>Inventory counter</h1>
        </div>
        <button className="text-button" onClick={logout}>
          Lock
        </button>
      </header>

      <section className="summary-grid" aria-label="Inventory totals">
        <SummaryCard label="Pins" value={totals.Pins} accent="blue" />
        <SummaryCard label="Shirts" value={totals.Shirts} accent="green" />
        <SummaryCard
          label="Guidebooks"
          value={totals.Guidebooks}
          accent="orange"
        />
      </section>

      {message && (
        <div className="notice" role="alert">
          {message}
        </div>
      )}

      <InventorySection
        title="Pins"
        subtitle="Add a sealed bag of 10 or a single loose pin."
        items={grouped.Pins}
        pending={pending}
        onAdjust={adjust}
        pinControls
      />
      <InventorySection
        title="Shirts"
        subtitle="Count shirts individually by size."
        items={grouped.Shirts}
        pending={pending}
        onAdjust={adjust}
      />
      <InventorySection
        title="Guidebooks & modules"
        subtitle="Count each printed copy individually."
        items={grouped.Guidebooks}
        pending={pending}
        onAdjust={adjust}
      />

      <section className="report-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">AUTOMATIC REPORT</p>
            <h2>Detailed stock report</h2>
          </div>
          <p className="muted">Live totals from every counter above.</p>
        </div>
        <div className="report-table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Category</th>
                <th>Variant</th>
                <th className="number-cell">In stock</th>
                <th>Last updated</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.item_key}>
                  <td className="item-name">{item.name}</td>
                  <td>{item.category}</td>
                  <td>{item.variant}</td>
                  <td className="number-cell">
                    <strong>{item.stock}</strong>
                  </td>
                  <td>{formatDate(item.updated_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <footer>Shared inventory • Updates are saved instantly</footer>
    </main>
  );
}

function SummaryCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent: string;
}) {
  return (
    <article className={`summary-card ${accent}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>items in stock</small>
    </article>
  );
}

function InventorySection({
  title,
  subtitle,
  items,
  pending,
  onAdjust,
  pinControls = false,
}: {
  title: string;
  subtitle: string;
  items: InventoryItem[];
  pending: string | null;
  onAdjust: (item: InventoryItem, delta: number) => void;
  pinControls?: boolean;
}) {
  return (
    <section className="inventory-section">
      <div className="section-heading">
        <div>
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
        </div>
        <span className="section-total">
          {items.reduce((sum, item) => sum + item.stock, 0)} total
        </span>
      </div>
      <div className="item-grid">
        {items.map((item) => (
          <article className="item-card" key={item.item_key}>
            <div className="item-card-head">
              <div>
                <span className={`swatch ${item.variant.toLowerCase()}`} />{" "}
                <span className="item-label">{item.variant}</span>
              </div>
              <strong>{item.stock}</strong>
            </div>
            <div className="controls">
              {pinControls ? (
                <>
                  <CounterButton
                    label="−10"
                    disabled={pending !== null || item.stock === 0}
                    active={pending === `${item.item_key}:-10`}
                    onClick={() => onAdjust(item, -10)}
                  />
                  <CounterButton
                    label="−1"
                    disabled={pending !== null || item.stock === 0}
                    active={pending === `${item.item_key}:-1`}
                    onClick={() => onAdjust(item, -1)}
                  />
                  <CounterButton
                    label="+1 pin"
                    primary
                    disabled={pending !== null}
                    active={pending === `${item.item_key}:1`}
                    onClick={() => onAdjust(item, 1)}
                  />
                  <CounterButton
                    label="+10 bag"
                    primary
                    disabled={pending !== null}
                    active={pending === `${item.item_key}:10`}
                    onClick={() => onAdjust(item, 10)}
                  />
                </>
              ) : (
                <>
                  <CounterButton
                    label="−1"
                    disabled={pending !== null || item.stock === 0}
                    active={pending === `${item.item_key}:-1`}
                    onClick={() => onAdjust(item, -1)}
                  />
                  <CounterButton
                    label="+1"
                    primary
                    disabled={pending !== null}
                    active={pending === `${item.item_key}:1`}
                    onClick={() => onAdjust(item, 1)}
                  />
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function CounterButton({
  label,
  onClick,
  disabled,
  active,
  primary = false,
}: {
  label: string;
  onClick: () => void;
  disabled: boolean;
  active: boolean;
  primary?: boolean;
}) {
  return (
    <button
      className={primary ? "counter-button primary" : "counter-button"}
      onClick={onClick}
      disabled={disabled}
    >
      {active ? "Saving…" : label}
    </button>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
