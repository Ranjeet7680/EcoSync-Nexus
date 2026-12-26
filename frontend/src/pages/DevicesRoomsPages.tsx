import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import type * as echarts from "echarts";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EChartBox } from "../components/EChartBox";
import { useEcoSync } from "../context/EcoSyncContext";
import { apiFetch } from "../lib/api";
import type { DeviceItem, RoomItem } from "../types/api";

const DEVICE_ICON: Record<string, string> = {
  ev: "ev_station",
  hvac: "heat_pump",
  water_pump: "water_pump",
  water_heater: "water_heater",
  lighting: "lightbulb",
  solar: "solar_power",
  battery: "battery_charging_full",
};

export const DevicesPage: React.FC = () => {
  const { activeSiteId, snapshot, pushToast, refreshAll } = useEcoSync();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "online" | "standby" | "offline">("all");
  const [roomFilter, setRoomFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingDev, setEditingDev] = useState<DeviceItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editMode, setEditMode] = useState("Eco-Smart");
  const [editPriority, setEditPriority] = useState(3);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const qc = useQueryClient();

  const devicesQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
  });
  const roomsQuery = useQuery({
    queryKey: ["rooms", activeSiteId],
    queryFn: () => apiFetch<RoomItem[]>(`/api/sites/${activeSiteId}/rooms`),
  });

  const toggleMut = useMutation({
    mutationFn: (id: string) => apiFetch<DeviceItem>(`/api/devices/${id}/toggle`, { method: "POST" }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["devices", activeSiteId] });
      refreshAll();
      pushToast(`${d.name} ${d.is_on ? "activated" : "put in standby"} (simulated)`, "success");
    },
    onError: (e: Error) => pushToast(e.message, "error"),
  });

  const offlineMut = useMutation({
    mutationFn: (id: string) => apiFetch<DeviceItem>(`/api/devices/${id}/offline`, { method: "POST" }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["devices", activeSiteId] });
      refreshAll();
      pushToast(`${d.name} telemetry lost (simulated offline)`, "error");
    },
  });

  const recoverMut = useMutation({
    mutationFn: (id: string) => apiFetch<DeviceItem>(`/api/devices/${id}/recover`, { method: "POST" }),
    onSuccess: (d) => {
      qc.invalidateQueries({ queryKey: ["devices", activeSiteId] });
      refreshAll();
      pushToast(`${d.name} connection recovered and resynchronized`, "success");
    },
  });

  const bulkMut = useMutation({
    mutationFn: ({ action, deviceIds }: { action: "on" | "off" | "eco"; deviceIds: string[] }) =>
      apiFetch(`/api/sites/${activeSiteId}/devices/bulk`, {
        method: "POST",
        body: JSON.stringify({ action, device_ids: deviceIds }),
      }),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["devices", activeSiteId] });
      refreshAll();
      setSelectedIds([]);
      pushToast(`Applied bulk action (${vars.action.toUpperCase()}) across ${vars.deviceIds.length} nodes`, "success");
    },
  });

  const saveEditMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/devices/${editingDev?.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: editName, mode: editMode, priority: editPriority }),
      }),
    onSuccess: () => {
      setEditingDev(null);
      qc.invalidateQueries({ queryKey: ["devices", activeSiteId] });
      refreshAll();
      pushToast("Updated device parameters", "success");
    },
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/devices/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      setConfirmDeleteId(null);
      qc.invalidateQueries({ queryKey: ["devices", activeSiteId] });
      refreshAll();
      pushToast("Device removed from site inventory", "info");
    },
  });

  const filtered = useMemo(() => {
    return (devicesQuery.data || []).filter((d) => {
      if (statusFilter !== "all" && d.status !== statusFilter) return false;
      if (roomFilter !== "all" && d.room_id !== roomFilter) return false;
      if (search && !d.name.toLowerCase().includes(search.toLowerCase()) && !d.category.toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [devicesQuery.data, statusFilter, roomFilter, search]);

  const sym = snapshot?.currency_symbol || "₹";
  const rate = snapshot?.active_tariff_rate ?? 7.0;

  return (
    <div className="flex flex-col gap-4">
      <div className="px-4 py-2.5 rounded-xl bg-dark-surface-container border border-cyan-accent/30 text-xs flex flex-wrap items-center justify-between gap-2">
        <span className="text-slate-300">
          Digital Twin Simulation Mode: switching or editing controls updates simulated power flow and forecasts; physical field relays require verified MQTT/OCPP acknowledgement.
        </span>
        <span className="font-mono text-cyan-accent">{filtered.length} visible nodes</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search devices or categories..."
            aria-label="Search devices"
            className="w-full sm:w-64 rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 text-body-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            aria-label="Filter by status"
            className="rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-sm"
          >
            <option value="all">All Status</option>
            <option value="online">Online</option>
            <option value="standby">Standby</option>
            <option value="offline">Offline</option>
          </select>
          <select
            value={roomFilter}
            onChange={(e) => setRoomFilter(e.target.value)}
            aria-label="Filter by room"
            className="rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 text-body-sm"
          >
            <option value="all">All Rooms</option>
            {(roomsQuery.data || []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <Link
          to="/devices/add"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md"
        >
          <span className="material-symbols-outlined text-[18px]">add</span>
          <span>Pair New Device</span>
        </Link>
      </div>

      {/* Bulk Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setSelectedIds(selectedIds.length === filtered.length ? [] : filtered.map((d) => d.id))
            }
            className="px-3 py-1 rounded-full border border-slate-700 hover:border-emerald-green"
          >
            {selectedIds.length === filtered.length && filtered.length > 0 ? "Deselect All" : "Select All Visible"}
          </button>
          <span className="font-mono text-slate-400">{selectedIds.length} selected</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={selectedIds.length === 0 || bulkMut.isPending}
            onClick={() => bulkMut.mutate({ action: "on", deviceIds: selectedIds })}
            className="px-3 py-1 rounded-full bg-emerald-green/20 text-emerald-green disabled:opacity-40"
          >
            Turn On
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0 || bulkMut.isPending}
            onClick={() => bulkMut.mutate({ action: "off", deviceIds: selectedIds })}
            className="px-3 py-1 rounded-full bg-amber-warn/20 text-amber-warn disabled:opacity-40"
          >
            Standby
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0 || bulkMut.isPending}
            onClick={() => bulkMut.mutate({ action: "eco", deviceIds: selectedIds })}
            className="px-3 py-1 rounded-full bg-cyan-accent/20 text-cyan-accent disabled:opacity-40"
          >
            Eco-Smart Mode
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((d) => {
          const dailyEstCost = ((d.current_kw ?? 0) * 6 * rate).toFixed(2);
          const healthLabel = d.status === "offline" ? "Heartbeat Missing" : (d.current_kw ?? 0) > d.rated_kw * 0.9 ? "Service Check Due" : "Healthy · 99%";
          return (
            <article
              key={d.id}
              className={`rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border p-5 flex flex-col justify-between gap-3 ${
                d.status === "offline"
                  ? "border-rose-alert/60"
                  : selectedIds.includes(d.id)
                    ? "border-emerald-green"
                    : "border-light-outline-variant dark:border-dark-outline-variant"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0">
                  <input
                    type="checkbox"
                    aria-label={`Select ${d.name}`}
                    checked={selectedIds.includes(d.id)}
                    onChange={() =>
                      setSelectedIds((prev) => (prev.includes(d.id) ? prev.filter((x) => x !== d.id) : [...prev, d.id]))
                    }
                    className="mt-1 accent-[#10D99A]"
                  />
                  <span className="material-symbols-outlined text-cyan-accent text-[22px] shrink-0" aria-hidden="true">
                    {DEVICE_ICON[d.category] || "electrical_services"}
                  </span>
                  <div className="min-w-0">
                    <Link to={`/devices/${d.id}`} className="font-title text-title-md hover:text-emerald-green block truncate">
                      {d.name}
                    </Link>
                    <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {d.room_name} · P{d.priority} · {d.mode}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-label-sm shrink-0 ${
                    d.status === "offline"
                      ? "bg-rose-alert/20 text-rose-alert"
                      : d.status === "online"
                        ? "bg-emerald-green/20 text-emerald-green"
                        : "bg-dark-surface-container text-dark-on-surface-variant"
                  }`}
                >
                  {d.status}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-lg bg-light-surface-container dark:bg-dark-surface-container p-2.5 text-xs">
                <div>
                  <span className="block text-[10px] text-slate-400">Live Load</span>
                  <span className="font-mono text-emerald-green">
                    {d.reading_available ? `${(d.current_kw ?? 0).toFixed(2)} kW` : "N/A"}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">Est. Daily Cost</span>
                  <span className="font-mono text-cyan-accent">{sym}{dailyEstCost}</span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400">Health</span>
                  <span className={d.status === "offline" ? "text-rose-alert" : "text-slate-300"}>{healthLabel}</span>
                </div>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Last sync: {d.last_seen_utc ? new Date(d.last_seen_utc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Live"}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDev(d);
                      setEditName(d.name);
                      setEditMode(d.mode);
                      setEditPriority(d.priority);
                    }}
                    className="hover:text-cyan-accent"
                  >
                    Edit
                  </button>
                  <button type="button" onClick={() => setConfirmDeleteId(d.id)} className="hover:text-rose-alert">
                    Remove
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                {d.status === "offline" ? (
                  <button
                    type="button"
                    onClick={() => recoverMut.mutate(d.id)}
                    className="w-full py-2 rounded-full bg-emerald-green text-on-emerald-green text-label-sm font-label"
                  >
                    Recover Telemetry
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => offlineMut.mutate(d.id)}
                      className="px-2.5 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-[11px] border border-slate-700"
                    >
                      Sim Fault
                    </button>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={d.is_on}
                      aria-label={`Toggle ${d.name}`}
                      onClick={() => toggleMut.mutate(d.id)}
                      className={`relative inline-flex h-7 w-12 items-center rounded-full p-1 ${
                        d.is_on ? "bg-emerald-green" : "bg-light-outline-variant dark:bg-dark-outline-variant"
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 rounded-full transition-transform ${
                          d.is_on ? "translate-x-5 bg-on-emerald-green" : "translate-x-0 bg-white"
                        }`}
                      />
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Inline Device Edit Modal */}
      {editingDev && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-md w-full rounded-2xl bg-[#091321] border border-slate-700 p-5 flex flex-col gap-3">
            <h3 className="font-headline text-title-lg text-slate-100">Edit Device Configuration</h3>
            <label className="text-xs text-slate-300 flex flex-col gap-1">
              <span>Device Name</span>
              <input value={editName} onChange={(e) => setEditName(e.target.value)} className="rounded-lg bg-[#050B14] border border-slate-700 px-3 py-2 text-slate-100" />
            </label>
            <label className="text-xs text-slate-300 flex flex-col gap-1">
              <span>Mode</span>
              <select value={editMode} onChange={(e) => setEditMode(e.target.value)} className="rounded-lg bg-[#050B14] border border-slate-700 px-3 py-2 text-slate-100">
                <option value="Eco-Smart">Eco-Smart</option>
                <option value="Manual">Manual</option>
                <option value="Scheduled">Scheduled</option>
                <option value="Standby">Standby</option>
              </select>
            </label>
            <label className="text-xs text-slate-300 flex flex-col gap-1">
              <span>Shedding Priority ({editPriority})</span>
              <input type="range" min={1} max={5} value={editPriority} onChange={(e) => setEditPriority(Number(e.target.value))} />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditingDev(null)} className="px-4 py-2 rounded-full border border-slate-700 text-xs text-slate-300">Cancel</button>
              <button type="button" onClick={() => saveEditMut.mutate()} className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green text-xs font-semibold">Save</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        title="Remove Smart Device"
        message="Remove this simulated device from active inventory? Historical totals remain in telemetry logs."
        confirmLabel="Remove Device"
        danger
        onCancel={() => setConfirmDeleteId(null)}
        onConfirm={() => confirmDeleteId && deleteMut.mutate(confirmDeleteId)}
      />
    </div>
  );
};

export const DeviceAddPage: React.FC = () => {
  const { activeSiteId, pushToast, refreshAll } = useEcoSync();
  const navigate = useNavigate();
  const roomsQuery = useQuery({
    queryKey: ["rooms", activeSiteId],
    queryFn: () => apiFetch<RoomItem[]>(`/api/sites/${activeSiteId}/rooms`),
  });

  const [name, setName] = useState("Smart Heat Recovery Fan");
  const [category, setCategory] = useState("hvac");
  const [roomId, setRoomId] = useState("");
  const [ratedKw, setRatedKw] = useState("1.8");
  const [priority, setPriority] = useState("3");
  const [step, setStep] = useState<"idle" | "discovering" | "failed" | "paired">("idle");
  const [pairedId, setPairedId] = useState<string | null>(null);
  const [qrScanText, setQrScanText] = useState("");

  const pairMut = useMutation({
    mutationFn: () =>
      apiFetch<DeviceItem>(`/api/sites/${activeSiteId}/devices/pair`, {
        method: "POST",
        body: JSON.stringify({
          name,
          category,
          room_id: roomId || roomsQuery.data?.[0]?.id || null,
          rated_kw: Math.max(0.1, Number(ratedKw) || 1.5),
          priority: Number(priority) || 3,
        }),
      }),
    onSuccess: (dev) => {
      setPairedId(dev.id);
      setStep("paired");
      refreshAll();
      pushToast(`Paired ${dev.name} successfully`, "success");
    },
    onError: (e: Error) => {
      setStep("failed");
      pushToast(e.message, "error");
    },
  });

  const handleSimulatedQrScan = () => {
    setQrScanText("MATTER-QR-IND-4920-HVAC");
    setName("Daikin Inverter Split AC (QR Paired)");
    setCategory("hvac");
    setRatedKw("1.65");
    pushToast("Parsed simulated Matter QR commissioning code.", "info");
  };

  const startPairing = (simulateFailure = false) => {
    setStep("discovering");
    window.setTimeout(() => {
      if (simulateFailure) {
        setStep("failed");
        pushToast("Simulated Zigbee handshake timeout — retry pairing.", "error");
      } else {
        pairMut.mutate();
      }
    }, 500);
  };

  return (
    <div className="max-w-2xl mx-auto w-full rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-headline text-headline-sm">Pair Simulated IoT Device</h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Discover, scan QR commissioning payload, assign room, and add to inventory
          </p>
        </div>
        <button
          type="button"
          onClick={handleSimulatedQrScan}
          className="px-3.5 py-2 rounded-full border border-cyan-accent/40 text-cyan-accent text-xs font-label"
        >
          Simulate QR Scan
        </button>
      </div>

      {qrScanText && (
        <div className="p-3 rounded-lg bg-cyan-accent/10 border border-cyan-accent/30 font-mono text-xs text-cyan-accent">
          Decoded Matter Commissioning Payload: {qrScanText}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Device Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Category</span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2"
          >
            <option value="hvac">HVAC</option>
            <option value="ev">EV Charger</option>
            <option value="water_pump">Water Pump</option>
            <option value="water_heater">Water Heater</option>
            <option value="lighting">Lighting</option>
            <option value="appliance">Appliance</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Assign Room / Zone</span>
          <select
            value={roomId || roomsQuery.data?.[0]?.id || ""}
            onChange={(e) => setRoomId(e.target.value)}
            className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2"
          >
            {(roomsQuery.data || []).map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-label-sm">
          <span>Rated Load (kW)</span>
          <input
            type="number"
            step="0.1"
            value={ratedKw}
            onChange={(e) => setRatedKw(e.target.value)}
            className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2 font-mono"
          />
        </label>
      </div>

      <label className="flex flex-col gap-1 text-label-sm">
        <span>Load Shedding Priority ({priority}: 1 = Critical, 5 = Deferrable)</span>
        <input type="range" min={1} max={5} value={priority} onChange={(e) => setPriority(e.target.value)} />
      </label>

      {step === "discovering" && (
        <div className="p-4 rounded-lg bg-dark-surface-container border border-cyan-accent/40 text-body-sm">
          Scanning Matter / Zigbee mesh... Verifying telemetry frame...
        </div>
      )}
      {step === "failed" && (
        <div className="p-4 rounded-lg bg-rose-alert/15 border border-rose-alert/40 text-rose-alert text-body-sm flex items-center justify-between">
          <span>Pairing handshake timed out. Check node power and retry.</span>
          <button
            type="button"
            onClick={() => startPairing(false)}
            className="px-3 py-1 rounded-full bg-rose-alert text-white text-label-sm"
          >
            Retry Pairing
          </button>
        </div>
      )}
      {step === "paired" && pairedId && (
        <div className="p-4 rounded-lg bg-emerald-green/15 border border-emerald-green/40 text-emerald-green text-body-sm flex items-center justify-between">
          <span>Device paired and active in room telemetry!</span>
          <button
            type="button"
            onClick={() => navigate(`/devices/${pairedId}`)}
            className="px-3 py-1 rounded-full bg-emerald-green text-on-emerald-green text-label-sm"
          >
            Open Device Detail →
          </button>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => startPairing(false)}
          disabled={step === "discovering"}
          className="px-5 py-2.5 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md"
        >
          Pair & Connect Device
        </button>
        <button
          type="button"
          onClick={() => startPairing(true)}
          disabled={step === "discovering"}
          className="px-4 py-2.5 min-h-[44px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-md"
        >
          Simulate Handshake Failure
        </button>
      </div>
    </div>
  );
};

export const DeviceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { theme, pushToast, refreshAll } = useEcoSync();
  const qc = useQueryClient();

  const devQuery = useQuery({
    queryKey: ["device-detail", id],
    queryFn: () => apiFetch<DeviceItem>(`/api/devices/${id}`),
    enabled: Boolean(id),
  });

  const dev = devQuery.data;
  const [nameInput, setNameInput] = useState("");
  const [modeInput, setModeInput] = useState("Eco-Smart");

  React.useEffect(() => {
    if (dev) {
      setNameInput(dev.name);
      setModeInput(dev.mode);
    }
  }, [dev]);

  const patchMut = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<DeviceItem>(`/api/devices/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["device-detail", id] });
      refreshAll();
      pushToast("Device configuration saved", "success");
    },
    onError: (e: Error) => pushToast(e.message, "error"),
  });

  const toggleMut = useMutation({
    mutationFn: () => apiFetch<DeviceItem>(`/api/devices/${id}/toggle`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["device-detail", id] });
      refreshAll();
      pushToast("Device power state updated", "success");
    },
    onError: (e: Error) => pushToast(e.message, "error"),
  });

  const recoverMut = useMutation({
    mutationFn: () => apiFetch<DeviceItem>(`/api/devices/${id}/recover`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["device-detail", id] });
      refreshAll();
      pushToast("Device resynchronized", "success");
    },
  });

  const option: echarts.EChartsOption = useMemo(() => {
    const pts = dev?.history_24h || [];
    const textColor = theme === "dark" ? "#94A8C0" : "#475569";
    return {
      tooltip: { trigger: "axis" },
      grid: { top: 20, right: 16, bottom: 26, left: 44 },
      xAxis: { type: "category", data: pts.map((p) => p.timestamp_utc.slice(11, 16)), axisLabel: { color: textColor } },
      yAxis: { type: "value", axisLabel: { color: textColor, formatter: "{value} kW" } },
      series: [{ type: "line", smooth: true, data: pts.map((p) => p.kw), lineStyle: { color: "#10D99A", width: 2.5 }, areaStyle: { color: "rgba(16,217,154,0.12)" } }],
    };
  }, [dev, theme]);

  if (!dev) {
    return <div className="p-6 rounded-xl bg-dark-surface-container-low">Loading device telemetry...</div>;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md">{dev.name}</h2>
          <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            ID: {dev.id} · Room: {dev.room_name} · Rated: {dev.rated_kw} kW
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-mono-lg text-emerald-green">
            {dev.reading_available ? `${(dev.current_kw ?? 0).toFixed(2)} kW` : "Unavailable"}
          </span>
          {dev.status === "offline" ? (
            <button
              type="button"
              onClick={() => recoverMut.mutate()}
              className="px-4 py-2 rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md"
            >
              Recover Connection
            </button>
          ) : (
            <button
              type="button"
              onClick={() => toggleMut.mutate()}
              className="px-4 py-2 min-h-[44px] rounded-full bg-electric-blue text-white font-label text-label-md"
            >
              {dev.is_on ? "Turn Off" : "Turn On"}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5">
          <h3 className="font-headline text-headline-sm mb-2">24-Hour Load Profile</h3>
          <EChartBox option={option} className="w-full h-64" ariaLabel="Device 24h profile" />
        </div>
        <div className="lg:col-span-5 rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3">
          <h3 className="font-headline text-headline-sm">Settings & Manual Override</h3>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Device Label</span>
            <input
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2"
            />
          </label>
          <label className="flex flex-col gap-1 text-label-sm">
            <span>Operating Mode</span>
            <select
              value={modeInput}
              onChange={(e) => setModeInput(e.target.value)}
              className="rounded-lg bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-3 py-2"
            >
              <option value="Eco-Smart">Eco-Smart</option>
              <option value="Manual">Manual Override</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Standby">Standby</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-body-sm mt-1">
            <input
              type="checkbox"
              checked={dev.manual_override}
              onChange={(e) => patchMut.mutate({ manual_override: e.target.checked })}
            />
            <span>Lock Manual Override (ignore AI shedding)</span>
          </label>
          <button
            type="button"
            onClick={() => patchMut.mutate({ name: nameInput, mode: modeInput })}
            className="mt-2 self-start px-5 py-2 min-h-[44px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-md"
          >
            Save Device Settings
          </button>
        </div>
      </div>
    </div>
  );
};

export const RoomsPage: React.FC = () => {
  const { activeSiteId, pushToast, refreshAll } = useEcoSync();
  const [newRoomName, setNewRoomName] = useState("");
  const qc = useQueryClient();

  const roomsQuery = useQuery({
    queryKey: ["rooms", activeSiteId],
    queryFn: () => apiFetch<RoomItem[]>(`/api/sites/${activeSiteId}/rooms`),
  });
  const devicesQuery = useQuery({
    queryKey: ["devices", activeSiteId],
    queryFn: () => apiFetch<DeviceItem[]>(`/api/sites/${activeSiteId}/devices`),
  });

  const createRoomMut = useMutation({
    mutationFn: () =>
      apiFetch(`/api/sites/${activeSiteId}/rooms`, {
        method: "POST",
        body: JSON.stringify({ name: newRoomName, zone_type: "conditioned", target_temp_c: 22.0 }),
      }),
    onSuccess: () => {
      setNewRoomName("");
      qc.invalidateQueries({ queryKey: ["rooms", activeSiteId] });
      pushToast("Zone created", "success");
    },
  });

  const moveDeviceMut = useMutation({
    mutationFn: ({ deviceId, roomId }: { deviceId: string; roomId: string }) =>
      apiFetch(`/api/devices/${deviceId}`, { method: "PATCH", body: JSON.stringify({ room_id: roomId }) }),
    onSuccess: () => {
      refreshAll();
      pushToast("Device reassigned to room", "success");
    },
  });

  const rooms = roomsQuery.data || [];
  const devices = devicesQuery.data || [];

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-4 flex flex-wrap items-center gap-3">
        <input
          value={newRoomName}
          onChange={(e) => setNewRoomName(e.target.value)}
          placeholder="New room or zone name..."
          className="flex-1 min-w-[200px] rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-4 py-2 text-body-sm"
        />
        <button
          type="button"
          disabled={!newRoomName.trim()}
          onClick={() => createRoomMut.mutate()}
          className="px-4 py-2 min-h-[42px] rounded-full bg-emerald-green text-on-emerald-green font-label text-label-sm disabled:opacity-50"
        >
          Add Room / Zone
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="rounded-xl bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-5 flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-headline text-headline-sm">{room.name}</h3>
                <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {room.zone_type} · {room.device_count} devices
                </p>
              </div>
              <span className="font-mono text-mono-lg text-cyan-accent">{room.total_kw.toFixed(2)} kW</span>
            </div>

            <div className="flex flex-col gap-2">
              {devices
                .filter((d) => d.room_id === room.id)
                .map((d) => (
                  <div key={d.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-light-surface-container dark:bg-dark-surface-container text-body-sm">
                    <span className="truncate font-medium">{d.name}</span>
                    <select
                      aria-label={`Assign room for ${d.name}`}
                      value={d.room_id || ""}
                      onChange={(e) => moveDeviceMut.mutate({ deviceId: d.id, roomId: e.target.value })}
                      className="rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-2 py-1 text-label-sm"
                    >
                      {rooms.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
