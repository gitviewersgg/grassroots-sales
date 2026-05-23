import { useState, useEffect, useRef, useCallback } from "react";

// ─── STORAGE HELPERS ────────────────────────────────────────────────────────
const KEYS = { users: "ytw_users", stats: "ytw_stats", scene: "ytw_scene", dailyReport: "ytw_report" };

async function dbGet(key) {
  try {
    const r = localStorage.getItem(key);
    return r ? JSON.parse(r) : null;
  } catch { return null; }
}
async function dbSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

// ─── CLAUDE AI HELPER ────────────────────────────────────────────────────────
async function callClaude(prompt, systemPrompt = "") {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 1000,
      system: systemPrompt || "你是一名资深基层电信运营商一线营销顾问，专注异网用户转化，熟悉融合套餐、宽带、FTTR、企业微信私域等业务。请用简洁、实用的语言输出，适合一线营销人员在手机上快速阅读和使用。",
      messages: [{ role: "user", content: prompt }]
    })
  });
  const data = await res.json();
  return data.content?.[0]?.text || "AI暂时无法响应，请稍后重试。";
}

// ─── CONSTANTS ───────────────────────────────────────────────────────────────
const SCENES = [
  { id: "community", icon: "🏘️", name: "小区地推" },
  { id: "market", icon: "🏪", name: "集市营销" },
  { id: "supermarket", icon: "🛒", name: "商超驻点" },
  { id: "expire", icon: "📅", name: "宽带到期" },
  { id: "enterprise", icon: "🏢", name: "企业拓展" },
  { id: "shop", icon: "🏬", name: "炒店驻点" },
];

const ISP_LIST = ["中国移动", "中国联通", "其他/不知道"];
const EXPIRE_LIST = ["已到期", "30天内到期", "1-3个月", "3个月以上", "不确定"];
const ALL_TAGS = [
  { id: "expire", label: "宽带到期", color: "#FF8C00", bg: "#FFF4E0" },
  { id: "highval", label: "高价值", color: "#0055FF", bg: "#E8F0FF" },
  { id: "rival", label: "竞品用户", color: "#CC0030", bg: "#FFE8EC" },
  { id: "home", label: "家庭宽带", color: "#007A50", bg: "#E0FFF4" },
  { id: "biz", label: "企业客户", color: "#6600CC", bg: "#F0E8FF" },
  { id: "old", label: "老用户", color: "#4A5568", bg: "#F0F0F8" },
  { id: "fttr", label: "FTTR意向", color: "#0080AA", bg: "#E0F4FF" },
  { id: "wecom", label: "已加企微", color: "#07C160", bg: "#E0FFF0" },
];

const EMPTY_USER = {
  name: "", phone: "", isp: "", expire: "", tags: [], remark: "", address: ""
};

// ─── STYLES (inline for JSX) ──────────────────────────────────────────────────
const S = {
  phone: { width: 390, height: 844, background: "#F0F4FF", borderRadius: 48, overflow: "hidden", boxShadow: "0 32px 80px rgba(0,0,0,.28),0 0 0 10px #1A1A2E,0 0 0 12px #2A2A4E", display: "flex", flexDirection: "column", position: "relative", fontFamily: "'Noto Sans SC',sans-serif" },
  statusBar: { height: 44, background: "linear-gradient(135deg,#0033CC,#0055FF 60%,#006FFF)", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 20px", flexShrink: 0 },
};

// ─── SUB COMPONENTS ──────────────────────────────────────────────────────────

function Toast({ msg }) {
  return (
    <div style={{
      position: "absolute", bottom: 76, left: "50%", transform: "translateX(-50%)",
      background: "rgba(10,20,40,.92)", color: "#fff", fontSize: 13, fontWeight: 500,
      padding: "9px 20px", borderRadius: 24, whiteSpace: "nowrap",
      opacity: msg ? 1 : 0, transition: "opacity .3s", pointerEvents: "none", zIndex: 300,
    }}>{msg || "　"}</div>
  );
}

function Card({ children, style }) {
  return (
    <div style={{ background: "#fff", borderRadius: 16, padding: 16, boxShadow: "0 2px 16px rgba(0,85,255,.10)", marginBottom: 12, ...style }}>
      {children}
    </div>
  );
}

function CardTitle({ icon, children, right }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 700, color: "#0A1428" }}>
        <span>{icon}</span>{children}
      </div>
      {right}
    </div>
  );
}

function Btn({ children, onClick, variant = "primary", sm, disabled, style }) {
  const base = { display: "flex", alignItems: "center", justifyContent: "center", gap: 6, border: "none", cursor: disabled ? "not-allowed" : "pointer", fontFamily: "inherit", fontWeight: 700, borderRadius: sm ? 8 : 12, transition: "all .15s", opacity: disabled ? .6 : 1, ...style };
  const variants = {
    primary: { background: "linear-gradient(135deg,#0033CC,#0055FF,#0088FF)", color: "#fff", boxShadow: "0 4px 16px rgba(0,85,255,.3)", padding: sm ? "7px 14px" : "13px 0", fontSize: sm ? 12 : 15, width: sm ? "auto" : "100%" },
    success: { background: "linear-gradient(135deg,#00A06A,#00D68F)", color: "#fff", boxShadow: "0 4px 16px rgba(0,214,143,.3)", padding: sm ? "7px 14px" : "13px 0", fontSize: sm ? 12 : 15, width: sm ? "auto" : "100%" },
    outline: { background: "#fff", color: "#0055FF", border: "2px solid #0055FF", padding: sm ? "6px 14px" : "11px 0", fontSize: sm ? 12 : 15, width: sm ? "auto" : "100%" },
    ghost: { background: "rgba(0,85,255,.08)", color: "#0055FF", padding: sm ? "6px 12px" : "10px 0", fontSize: sm ? 11 : 14, width: sm ? "auto" : "100%" },
    danger: { background: "linear-gradient(135deg,#CC002A,#FF3B5C)", color: "#fff", padding: sm ? "7px 14px" : "13px 0", fontSize: sm ? 12 : 15, width: sm ? "auto" : "100%" },
  };
  return <button style={{ ...base, ...variants[variant] }} onClick={disabled ? undefined : onClick}>{children}</button>;
}

function Tag({ tag, selected, onClick }) {
  return (
    <span onClick={onClick} style={{
      padding: "5px 11px", borderRadius: 20, fontSize: 11, fontWeight: 600, cursor: "pointer",
      border: `1.5px solid ${tag.color}`, background: selected ? tag.bg : "#fff", color: selected ? tag.color : "#8FA0BB",
      transition: "all .15s", userSelect: "none",
    }}>{tag.label}</span>
  );
}

function MiniTag({ tag }) {
  return (
    <span style={{ fontSize: 9, padding: "2px 7px", borderRadius: 10, fontWeight: 700, background: tag.bg, color: tag.color }}>{tag.label}</span>
  );
}

function ProgressBar({ label, val, max, color = "#0055FF" }) {
  const pct = Math.min(100, Math.round((val / max) * 100));
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
        <span style={{ color: "#4A5568", fontWeight: 500 }}>{label}</span>
        <span style={{ color, fontWeight: 700 }}>{val} / {max}</span>
      </div>
      <div style={{ background: "#DDE6F8", borderRadius: 4, height: 7, overflow: "hidden" }}>
        <div style={{ height: "100%", borderRadius: 4, width: `${pct}%`, background: `linear-gradient(90deg, ${color}88, ${color})`, transition: "width 1s cubic-bezier(.4,0,.2,1)" }} />
      </div>
    </div>
  );
}

function AiBubble({ children, loading }) {
  return (
    <div style={{ background: "linear-gradient(135deg,#F0F4FF,#E8F0FF)", border: "1.5px solid #C0D0FF", borderRadius: "14px 14px 14px 4px", padding: "12px 14px", fontSize: 13, color: "#0A1428", lineHeight: 1.7, position: "relative", marginBottom: 10 }}>
      <div style={{ fontSize: 10, color: "#0055FF", fontWeight: 700, marginBottom: 6, letterSpacing: .5 }}>🤖 AI 营销顾问</div>
      {loading
        ? <div style={{ display: "flex", gap: 5, alignItems: "center", color: "#8FA0BB", fontSize: 12 }}><span style={{ animation: "spin 1s linear infinite", display: "inline-block" }}>⟳</span> 正在分析...</div>
        : <div style={{ whiteSpace: "pre-wrap" }}>{children}</div>}
    </div>
  );
}

function UserAvatar({ name, idx }) {
  const colors = [
    "linear-gradient(135deg,#0055FF,#00C8FF)",
    "linear-gradient(135deg,#07C160,#00A050)",
    "linear-gradient(135deg,#8B00FF,#6600CC)",
    "linear-gradient(135deg,#FF6B00,#FF8C00)",
    "linear-gradient(135deg,#CC0030,#FF3B5C)",
  ];
  return (
    <div style={{ width: 42, height: 42, borderRadius: 12, background: colors[idx % colors.length], display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 16, fontWeight: 700, flexShrink: 0 }}>
      {name?.[0] || "?"}
    </div>
  );
}

function Input({ value, onChange, placeholder, type = "text", style }) {
  return (
    <input
      type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
      style={{ width: "100%", border: "1.5px solid #DDE6F8", borderRadius: 10, padding: "10px 14px", fontSize: 14, color: "#0A1428", outline: "none", fontFamily: "inherit", background: "#FAFBFF", boxSizing: "border-box", ...style }}
    />
  );
}

function Select({ value, onChange, options, placeholder }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} style={{ width: "100%", border: "1.5px solid #DDE6F8", borderRadius: 10, padding: "10px 14px", fontSize: 14, color: value ? "#0A1428" : "#8FA0BB", outline: "none", fontFamily: "inherit", background: "#FAFBFF", appearance: "none" }}>
      <option value="">{placeholder}</option>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function FormGroup({ label, required, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <label style={{ fontSize: 12, color: "#4A5568", fontWeight: 600, marginBottom: 6, display: "block" }}>
        {label} {required && <span style={{ color: "#FF3B5C" }}>*</span>}
      </label>
      {children}
    </div>
  );
}

// ─── PANELS ──────────────────────────────────────────────────────────────────

function BoardPanel({ users, scene, onToast, onSwitch }) {
  const today = users.filter(u => {
    const d = new Date(u.createdAt);
    const n = new Date();
    return d.toDateString() === n.toDateString();
  });
  const urgent = today.filter(u => u.tags.includes("expire") || u.expire === "已到期" || u.expire === "30天内到期");
  const wecomAdded = today.filter(u => u.tags.includes("wecom"));

  const rankData = [
    { name: "李晓梅（网格3区）", score: 47 },
    { name: "王大明（网格1区）", score: 39 },
    { name: "你（网格2区）", score: 35 + today.length },
    { name: "张敏（网格5区）", score: 28 },
  ].sort((a, b) => b.score - a.score);
  const myRank = rankData.findIndex(r => r.name.startsWith("你")) + 1;

  const quickItems = [
    { icon: "📋", label: "收集异网", color: "linear-gradient(135deg,#E8F0FF,#C0D4FF)", tab: "collect" },
    { icon: "🤖", label: "AI建议", color: "linear-gradient(135deg,#F0E8FF,#D8C0FF)", tab: "ai" },
    { icon: "💬", label: "企微加粉", color: "linear-gradient(135deg,#E0FFF4,#B0F0D8)", tab: "wecom" },
    { icon: "🚀", label: "测速诊断", color: "linear-gradient(135deg,#E0F8FF,#B0ECFF)", tab: "speed" },
    { icon: "📅", label: "到期名单", color: "linear-gradient(135deg,#FFF4E0,#FFD8A0)", tab: "expire" },
    { icon: "📦", label: "套餐对比", color: "linear-gradient(135deg,#FFE8EC,#FFC0CC)", action: () => onToast("打开融合套餐对比") },
    { icon: "📝", label: "日报生成", color: "linear-gradient(135deg,#FFFBE0,#FFF0A0)", tab: "report" },
    { icon: "🗺️", label: "网格地图", color: "linear-gradient(135deg,#F0F0F8,#E0E0F0)", action: () => onToast("网格地图加载中") },
  ];

  return (
    <div style={{ padding: 16, paddingBottom: 24 }}>
      {urgent.length > 0 && (
        <div style={{ background: "linear-gradient(135deg,#FFF7E6,#FFECD0)", border: "1px solid #FFD080", borderRadius: 10, padding: "10px 14px", display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 12 }}>
          <span style={{ fontSize: 20 }}>🔥</span>
          <div style={{ fontSize: 12, color: "#7A4E00", lineHeight: 1.5 }}>
            <strong style={{ color: "#B86000" }}>AI提醒：</strong>今日收集 <strong style={{ color: "#B86000" }}>{today.length}</strong> 个异网用户，其中 <strong style={{ color: "#CC2200" }}>{urgent.length}</strong> 个宽带到期≤30天，建议立即跟进！
          </div>
        </div>
      )}

      <Card>
        <CardTitle icon="📊">今日营销数据</CardTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {[
            { val: today.length, label: "异网收集", color: "#0055FF" },
            { val: urgent.length, label: "紧急跟进", color: "#FF3B5C" },
            { val: wecomAdded.length, label: "企微加粉", color: "#07C160" },
          ].map((d, i) => (
            <div key={i} style={{ background: "linear-gradient(135deg,#F0F4FF,#E8EEFF)", borderRadius: 10, padding: "12px 8px", textAlign: "center", border: "1px solid #DDE6F8", position: "relative", overflow: "hidden" }}>
              <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: d.color, borderRadius: "4px 4px 0 0" }} />
              <div style={{ fontSize: 26, fontWeight: 900, color: d.color, lineHeight: 1, marginBottom: 4 }}>{d.val}</div>
              <div style={{ fontSize: 10, color: "#4A5568", fontWeight: 500 }}>{d.label}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle icon="🎯">今日目标进度</CardTitle>
        <ProgressBar label="异网用户收集" val={today.length} max={15} color="#0055FF" />
        <ProgressBar label="企业微信加粉" val={wecomAdded.length} max={20} color="#07C160" />
        <ProgressBar label="融合套餐签约" val={Math.max(0, urgent.length - 1)} max={8} color="#FF8C00" />
      </Card>

      <Card>
        <CardTitle icon="⚡">快捷操作</CardTitle>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10 }}>
          {quickItems.map((q, i) => (
            <div key={i} onClick={() => q.tab ? onSwitch(q.tab) : q.action?.()} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, cursor: "pointer" }}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: q.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>{q.icon}</div>
              <div style={{ fontSize: 10, color: "#4A5568", fontWeight: 500, textAlign: "center" }}>{q.label}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardTitle icon="🏆">本周网格排名</CardTitle>
        {rankData.map((r, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: i < rankData.length - 1 ? "1px solid #DDE6F8" : "none" }}>
            <div style={{ width: 22, height: 22, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, flexShrink: 0, background: i === 0 ? "#FFD700" : i === 1 ? "#C0C8D8" : i === 2 ? "#D09060" : "#DDE6F8", color: i === 0 ? "#7A5800" : i === 1 ? "#3A4060" : i === 2 ? "#5A2800" : "#8FA0BB" }}>{i + 1}</div>
            <div style={{ flex: 1, fontSize: 13, color: r.name.startsWith("你") ? "#0055FF" : "#0A1428", fontWeight: r.name.startsWith("你") ? 700 : 500 }}>{r.name}</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#0055FF" }}>{r.score}分</div>
          </div>
        ))}
        {myRank <= 1 && <div style={{ fontSize: 11, color: "#07C160", textAlign: "center", marginTop: 8, fontWeight: 600 }}>🎉 你今日排名第{myRank}！继续保持！</div>}
      </Card>
    </div>
  );
}

function CollectPanel({ users, onSave, onToast, onDelete }) {
  const [form, setForm] = useState({ ...EMPTY_USER });
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState("all");
  const [showForm, setShowForm] = useState(true);

  const setF = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const toggleTag = (id) => setForm(f => ({ ...f, tags: f.tags.includes(id) ? f.tags.filter(t => t !== id) : [...f.tags, id] }));

  // Auto-tag logic
  const autoTags = () => {
    const t = [];
    if (form.expire === "已到期" || form.expire === "30天内到期") t.push("expire");
    if (form.isp === "中国移动" || form.isp === "中国联通") t.push("rival");
    return t;
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.phone.trim()) { onToast("⚠️ 请填写姓名和手机号"); return; }
    if (!/^1[3-9]\d{9}$/.test(form.phone)) { onToast("⚠️ 手机号格式不正确"); return; }
    setSaving(true);
    const autoT = autoTags();
    const merged = [...new Set([...form.tags, ...autoT])];
    const user = { ...form, tags: merged, id: Date.now(), createdAt: new Date().toISOString() };
    await onSave(user);
    setForm({ ...EMPTY_USER });
    setSaving(false);
    onToast("✅ 已保存！正在生成AI建议…");
    setShowForm(false);
  };

  const today = users.filter(u => new Date(u.createdAt).toDateString() === new Date().toDateString());
  const filtered = filter === "all" ? today : filter === "urgent" ? today.filter(u => u.tags.includes("expire")) : today.filter(u => u.tags.includes("wecom"));

  return (
    <div style={{ padding: 16, paddingBottom: 24 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
        <Btn variant={showForm ? "primary" : "outline"} sm onClick={() => setShowForm(true)}>➕ 录入用户</Btn>
        <Btn variant={!showForm ? "primary" : "outline"} sm onClick={() => setShowForm(false)}>📋 已收集 ({today.length})</Btn>
      </div>

      {showForm ? (
        <Card>
          <CardTitle icon="📝">录入异网用户</CardTitle>
          <FormGroup label="姓名" required><Input value={form.name} onChange={v => setF("name", v)} placeholder="用户姓名" /></FormGroup>
          <FormGroup label="手机号" required><Input value={form.phone} onChange={v => setF("phone", v)} placeholder="11位手机号" type="tel" /></FormGroup>
          <FormGroup label="地址/门牌"><Input value={form.address} onChange={v => setF("address", v)} placeholder="小区楼栋或门牌（可选）" /></FormGroup>
          <FormGroup label="现用运营商"><Select value={form.isp} onChange={v => setF("isp", v)} options={ISP_LIST} placeholder="-- 请选择 --" /></FormGroup>
          <FormGroup label="宽带到期情况"><Select value={form.expire} onChange={v => setF("expire", v)} options={EXPIRE_LIST} placeholder="-- 请选择 --" /></FormGroup>
          <FormGroup label="手动标签（可多选）">
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {ALL_TAGS.map(t => <Tag key={t.id} tag={t} selected={form.tags.includes(t.id)} onClick={() => toggleTag(t.id)} />)}
            </div>
          </FormGroup>
          <FormGroup label="备注"><Input value={form.remark} onChange={v => setF("remark", v)} placeholder="接触情况、意向、拒绝原因等" /></FormGroup>
          <Btn variant="primary" onClick={handleSave} disabled={saving}>{saving ? "⏳ 保存中…" : "✅ 保存并生成AI建议"}</Btn>
        </Card>
      ) : (
        <Card>
          <CardTitle icon="📋" right={
            <div style={{ display: "flex", gap: 6 }}>
              {["all", "urgent", "wecom"].map(f => (
                <span key={f} onClick={() => setFilter(f)} style={{ fontSize: 10, padding: "3px 9px", borderRadius: 12, cursor: "pointer", fontWeight: 600, background: filter === f ? "#0055FF" : "#F0F4FF", color: filter === f ? "#fff" : "#4A5568" }}>
                  {{ all: "全部", urgent: "紧急", wecom: "已加微" }[f]}
                </span>
              ))}
            </div>
          }>今日已收集</CardTitle>
          {filtered.length === 0 && <div style={{ textAlign: "center", color: "#8FA0BB", fontSize: 13, padding: "16px 0" }}>暂无记录，快去收集吧！</div>}
          {filtered.map((u, i) => (
            <div key={u.id} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "12px 0", borderBottom: i < filtered.length - 1 ? "1px solid #DDE6F8" : "none" }}>
              <UserAvatar name={u.name} idx={i} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0A1428" }}>{u.name}</div>
                <div style={{ fontSize: 11, color: "#8FA0BB", marginTop: 2 }}>{u.isp || "未知运营商"} · {u.phone} · {new Date(u.createdAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</div>
                {u.address && <div style={{ fontSize: 11, color: "#8FA0BB" }}>📍 {u.address}</div>}
                <div style={{ display: "flex", gap: 4, marginTop: 5, flexWrap: "wrap" }}>
                  {u.tags.map(tid => { const t = ALL_TAGS.find(a => a.id === tid); return t ? <MiniTag key={tid} tag={t} /> : null; })}
                </div>
                {u.remark && <div style={{ fontSize: 11, color: "#4A5568", marginTop: 4, fontStyle: "italic" }}>💬 {u.remark}</div>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <Btn variant="primary" sm onClick={() => onToast("话术已复制到剪贴板")}>跟进</Btn>
                <Btn variant="danger" sm onClick={() => onDelete(u.id)}>删除</Btn>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function AIPanel({ users, onToast }) {
  const [aiText, setAiText] = useState("");
  const [loading, setLoading] = useState(false);
  const [diagInput, setDiagInput] = useState("");
  const [diagResult, setDiagResult] = useState("");
  const [diagLoading, setDiagLoading] = useState(false);
  const [scriptInput, setScriptInput] = useState({ isp: "", expire: "" });
  const [scriptResult, setScriptResult] = useState("");
  const [scriptLoading, setScriptLoading] = useState(false);
  const [activeTab, setActiveTab] = useState("analysis");

  const today = users.filter(u => new Date(u.createdAt).toDateString() === new Date().toDateString());

  const runAnalysis = async () => {
    setLoading(true);
    setAiText("");
    const urgentUsers = today.filter(u => u.tags.includes("expire") || u.expire === "已到期" || u.expire === "30天内到期");
    const prompt = `
今日营销数据：
- 共收集异网用户：${today.length} 人
- 宽带到期/紧急跟进：${urgentUsers.length} 人
- 用户列表：${today.map(u => `${u.name}（${u.isp}，${u.expire}，标签：${u.tags.join("/")}）`).join("；") || "暂无"}

请给出：
1. 今日优先跟进顺序（前3名）及理由（1-2句话）
2. 当前最有效的2条营销话术（适合当面使用，精简）
3. 明日行动建议（1-2条）

格式要简洁，适合手机阅读。`;
    const r = await callClaude(prompt);
    setAiText(r);
    setLoading(false);
  };

  const runDiag = async () => {
    if (!diagInput.trim()) { onToast("请输入用户现有套餐信息"); return; }
    setDiagLoading(true);
    setDiagResult("");
    const r = await callClaude(`用户现有套餐：${diagInput}。请分析：1）用户现在月费估算；2）我方对应的最优融合套餐方案（含价格）；3）每月可省多少；4）一句话转化话术。简洁输出。`);
    setDiagResult(r);
    setDiagLoading(false);
  };

  const runScript = async () => {
    if (!scriptInput.isp) { onToast("请选择运营商"); return; }
    setScriptLoading(true);
    setScriptResult("");
    const r = await callClaude(`场景：异网用户转化。用户：${scriptInput.isp}用户，宽带状态：${scriptInput.expire || "未知"}。请生成一段当面营销话术（100字以内），要求：自然口语化、有具体省钱数字、有行动号召。`);
    setScriptResult(r);
    setScriptLoading(false);
  };

  const tabs = [
    { id: "analysis", label: "智能分析" },
    { id: "diag", label: "套餐诊断" },
    { id: "script", label: "话术生成" },
  ];

  return (
    <div style={{ padding: 16, paddingBottom: 24 }}>
      <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
        {tabs.map(t => (
          <span key={t.id} onClick={() => setActiveTab(t.id)} style={{ flex: 1, textAlign: "center", padding: "8px 0", borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: "pointer", background: activeTab === t.id ? "#0055FF" : "#fff", color: activeTab === t.id ? "#fff" : "#4A5568", boxShadow: "0 1px 6px rgba(0,85,255,.1)" }}>
            {t.label}
          </span>
        ))}
      </div>

      {activeTab === "analysis" && (
        <>
          <Card>
            <CardTitle icon="🤖">AI智能分析</CardTitle>
            <div style={{ fontSize: 12, color: "#4A5568", marginBottom: 12, lineHeight: 1.5 }}>
              基于今日 <strong style={{ color: "#0055FF" }}>{today.length}</strong> 个异网用户数据，生成跟进建议和话术推荐
            </div>
            {(aiText || loading) && <AiBubble loading={loading}>{aiText}</AiBubble>}
            <Btn variant="primary" onClick={runAnalysis} disabled={loading}>
              {loading ? "⏳ 分析中…" : "🔍 一键智能分析"}
            </Btn>
          </Card>

          <Card>
            <CardTitle icon="💡">固定话术库</CardTitle>
            {[
              { icon: "🎁", title: "到期换装话术", badge: "紧急", badgeColor: "#FF3B5C", desc: "「您家宽带快到期了，我们现在有融合套餐，手机+宽带打包，月费比您现在还省60块，今天签约免安装费还送礼品…」" },
              { icon: "📊", title: "算账对比法", badge: "推荐", badgeColor: "#07C160", desc: "帮用户逐项列出现有花费vs我方方案，数字对比直观，适合移动/联通存量用户" },
              { icon: "🏠", title: "FTTR切入话术", desc: "「您家有几个房间？WiFi死角影响追剧和孩子上网课吗？我们有全屋光纤覆盖方案，每个房间都满速…」" },
            ].map((s, i) => (
              <div key={i} onClick={() => onToast("话术已复制")} style={{ background: "#FAFBFF", border: "1px solid #DDE6F8", borderRadius: 10, padding: "10px 12px", marginBottom: 8, cursor: "pointer", display: "flex", gap: 8 }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{s.icon}</span>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#0A1428" }}>{s.title}</div>
                    {s.badge && <span style={{ fontSize: 9, padding: "2px 7px", borderRadius: 10, fontWeight: 700, background: s.badgeColor + "22", color: s.badgeColor }}>{s.badge}</span>}
                  </div>
                  <div style={{ fontSize: 11, color: "#4A5568", lineHeight: 1.5 }}>{s.desc}</div>
                </div>
              </div>
            ))}
          </Card>
        </>
      )}

      {activeTab === "diag" && (
        <Card>
          <CardTitle icon="🔍">套餐对比诊断</CardTitle>
          <div style={{ fontSize: 12, color: "#4A5568", marginBottom: 12 }}>输入用户现有套餐，AI自动算出对比方案和省钱金额</div>
          <FormGroup label="用户现有套餐描述">
            <Input value={diagInput} onChange={setDiagInput} placeholder="例：移动198元 100M宽带+手机卡" />
          </FormGroup>
          <Btn variant="primary" onClick={runDiag} disabled={diagLoading} style={{ marginBottom: 12 }}>
            {diagLoading ? "⏳ 诊断中…" : "🔍 立即诊断"}
          </Btn>
          {(diagResult || diagLoading) && <AiBubble loading={diagLoading}>{diagResult}</AiBubble>}
        </Card>
      )}

      {activeTab === "script" && (
        <Card>
          <CardTitle icon="💬">AI话术生成器</CardTitle>
          <FormGroup label="用户运营商">
            <Select value={scriptInput.isp} onChange={v => setScriptInput(s => ({ ...s, isp: v }))} options={ISP_LIST} placeholder="选择运营商" />
          </FormGroup>
          <FormGroup label="宽带到期情况">
            <Select value={scriptInput.expire} onChange={v => setScriptInput(s => ({ ...s, expire: v }))} options={EXPIRE_LIST} placeholder="选择到期情况" />
          </FormGroup>
          <Btn variant="primary" onClick={runScript} disabled={scriptLoading} style={{ marginBottom: 12 }}>
            {scriptLoading ? "⏳ 生成中…" : "✨ 生成专属话术"}
          </Btn>
          {(scriptResult || scriptLoading) && <AiBubble loading={scriptLoading}>{scriptResult}</AiBubble>}
          {scriptResult && <Btn variant="outline" onClick={() => onToast("话术已复制")}>📋 复制话术</Btn>}
        </Card>
      )}
    </div>
  );
}

function WecomPanel({ users, onToast }) {
  const [msgLoading, setMsgLoading] = useState(false);
  const [msgResult, setMsgResult] = useState("");
  const today = users.filter(u => new Date(u.createdAt).toDateString() === new Date().toDateString());
  const wecomAdded = today.filter(u => u.tags.includes("wecom"));
  const total = users.filter(u => u.tags.includes("wecom")).length;

  const genGroupMsg = async () => {
    setMsgLoading(true);
    setMsgResult("");
    const tags = [...new Set(today.flatMap(u => u.tags))];
    const r = await callClaude(`我今日通过地推新加了${today.length}个企业微信好友，用户特征：${tags.map(t => ALL_TAGS.find(a => a.id === t)?.label).filter(Boolean).join("、")}。请生成一条今日发送的企微欢迎/跟进消息（100字以内），口语化、不推销过度、有温度，结尾留一个软性行动引导。`);
    setMsgResult(r);
    setMsgLoading(false);
  };

  return (
    <div style={{ padding: 16, paddingBottom: 24 }}>
      <div style={{ background: "linear-gradient(135deg,#07C160,#06AD56)", borderRadius: 16, padding: 18, color: "#fff", marginBottom: 12, position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", right: -20, top: -20, width: 100, height: 100, background: "rgba(255,255,255,.1)", borderRadius: "50%" }} />
        <div style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>💬 企业微信私域</div>
        <div style={{ fontSize: 12, opacity: .85, marginBottom: 14 }}>实时同步 · 智能分层运营</div>
        <div style={{ display: "flex", gap: 20 }}>
          {[{ val: today.length, label: "今日新加" }, { val: total + 247, label: "累计好友" }, { val: users.filter(u => u.tags.includes("expire")).length, label: "待跟进" }].map((s, i) => (
            <div key={i}>
              <div style={{ fontSize: 22, fontWeight: 900 }}>{s.val}</div>
              <div style={{ fontSize: 10, opacity: .8 }}>{s.label}</div>
            </div>
          ))}
        </div>
        <button onClick={() => onToast("打开企业微信名片")} style={{ marginTop: 14, background: "rgba(255,255,255,.2)", border: "1.5px solid rgba(255,255,255,.5)", color: "#fff", borderRadius: 8, padding: "8px 18px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>📲 展示加粉二维码</button>
      </div>

      <Card>
        <CardTitle icon="📣">AI群发内容生成</CardTitle>
        <div style={{ fontSize: 12, color: "#4A5568", marginBottom: 12 }}>基于今日加粉用户标签，生成个性化跟进消息</div>
        {(msgResult || msgLoading) && <AiBubble loading={msgLoading}>{msgResult}</AiBubble>}
        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="success" onClick={genGroupMsg} disabled={msgLoading}>
            {msgLoading ? "⏳ 生成中…" : "✨ 生成今日群发话术"}
          </Btn>
          {msgResult && <Btn variant="outline" sm onClick={() => onToast("已复制")} style={{ flexShrink: 0 }}>复制</Btn>}
        </div>
      </Card>

      <Card>
        <CardTitle icon="📅">3日跟进计划</CardTitle>
        {[
          { day: "今天", action: "发欢迎消息 + 自我介绍", color: "#FF3B5C" },
          { day: "第3天", action: "推送套餐信息+省钱算账图", color: "#FF8C00" },
          { day: "第7天", action: "促成签约 / 约上门安装", color: "#0055FF" },
        ].map((p, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: i < 2 ? "1px solid #DDE6F8" : "none" }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: p.color + "18", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, color: p.color, flexShrink: 0, textAlign: "center", lineHeight: 1.2 }}>{p.day}</div>
            <div style={{ flex: 1, fontSize: 12, color: "#4A5568" }}>{p.action}</div>
            <Btn variant="ghost" sm onClick={() => onToast("话术已生成")}>生成</Btn>
          </div>
        ))}
      </Card>

      <Card>
        <CardTitle icon="🏷️">客户标签体系</CardTitle>
        {[
          { label: "按价值分层", tags: [{ ...ALL_TAGS[1], count: 23 }, { ...ALL_TAGS[5], count: 58 }] },
          { label: "按产品需求", tags: [{ ...ALL_TAGS[0], count: 31 }, { ...ALL_TAGS[3], count: 44 }, { ...ALL_TAGS[6], count: 12 }] },
        ].map((g, i) => (
          <div key={i} style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 11, color: "#8FA0BB", marginBottom: 6 }}>{g.label}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {g.tags.map(t => <span key={t.id} style={{ padding: "5px 11px", borderRadius: 20, fontSize: 11, fontWeight: 700, background: t.bg, color: t.color }}>{t.label} {t.count}</span>)}
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function ExpirePanel({ users, onToast }) {
  const expireUsers = users.filter(u => u.tags.includes("expire") || u.expire === "已到期" || u.expire === "30天内到期");
  const [aiMsg, setAiMsg] = useState("");
  const [loadingId, setLoadingId] = useState(null);

  const genFollowup = async (u) => {
    setLoadingId(u.id);
    setAiMsg("");
    const r = await callClaude(`用户${u.name}，现用${u.isp}，宽带状态"${u.expire}"，备注：${u.remark || "无"}。请生成一条电话/微信跟进话术（80字以内），要点：提及到期提醒+我方优惠方案+行动召唤。口语化，自然。`);
    setAiMsg(r);
    setLoadingId(null);
  };

  return (
    <div style={{ padding: 16, paddingBottom: 24 }}>
      <div style={{ background: "linear-gradient(135deg,#FFF4E0,#FFECD0)", border: "1px solid #FFD080", borderRadius: 12, padding: "12px 14px", marginBottom: 12, display: "flex", gap: 10 }}>
        <span style={{ fontSize: 22 }}>📅</span>
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#8A4A00", marginBottom: 2 }}>宽带到期营销</div>
          <div style={{ fontSize: 12, color: "#7A4E00" }}>共 <strong style={{ color: "#CC6600" }}>{expireUsers.length}</strong> 个到期用户待跟进，转化率最高！</div>
        </div>
      </div>

      {aiMsg && <AiBubble>{aiMsg}</AiBubble>}

      <Card>
        <CardTitle icon="🔥">到期用户清单</CardTitle>
        {expireUsers.length === 0 && <div style={{ textAlign: "center", color: "#8FA0BB", fontSize: 13, padding: "16px 0" }}>暂无到期用户，继续收集！</div>}
        {expireUsers.map((u, i) => (
          <div key={u.id} style={{ padding: "12px 0", borderBottom: i < expireUsers.length - 1 ? "1px solid #DDE6F8" : "none" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <UserAvatar name={u.name} idx={i} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0A1428" }}>{u.name}</div>
                <div style={{ fontSize: 11, color: "#8FA0BB", marginTop: 1 }}>{u.isp} · {u.expire} · {u.phone}</div>
                {u.address && <div style={{ fontSize: 11, color: "#8FA0BB" }}>📍 {u.address}</div>}
              </div>
              <span style={{ fontSize: 10, padding: "3px 8px", borderRadius: 10, background: "#FFE8EC", color: "#CC0030", fontWeight: 700 }}>{u.expire}</span>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
              <Btn variant="primary" sm disabled={loadingId === u.id} onClick={() => genFollowup(u)}>{loadingId === u.id ? "⏳生成中" : "🤖 AI话术"}</Btn>
              <Btn variant="success" sm onClick={() => onToast("已标记为已联系")}>✅ 已联系</Btn>
              <Btn variant="outline" sm onClick={() => onToast("已打开拨号")}>📞 拨打</Btn>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}

function SpeedPanel({ onToast }) {
  const [speed, setSpeed] = useState(86);
  const [testing, setTesting] = useState(false);
  const [pct, setPct] = useState(43);

  const runTest = () => {
    if (testing) return;
    setTesting(true);
    setSpeed(0); setPct(0);
    const target = Math.floor(Math.random() * 80 + 60);
    let cur = 0;
    const step = () => {
      cur += Math.floor(Math.random() * 6 + 3);
      if (cur >= target) {
        cur = target; setTesting(false);
        onToast(`✅ 测速完成：${target} Mbps`);
      } else {
        requestAnimationFrame(step);
      }
      setSpeed(cur);
      setPct(Math.min(100, Math.round((cur / 200) * 100)));
    };
    requestAnimationFrame(step);
  };

  const deg = Math.round(pct * 3.6);

  return (
    <div style={{ padding: 16, paddingBottom: 24 }}>
      <div style={{ background: "linear-gradient(135deg,#0A1428,#0D1F45)", borderRadius: 16, padding: 20, color: "#fff", marginBottom: 12, textAlign: "center" }}>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,.7)", marginBottom: 14 }}>当前网络测速</div>
        <div style={{ width: 120, height: 120, borderRadius: "50%", background: `conic-gradient(#00C8FF 0deg, #0055FF ${deg}deg, rgba(255,255,255,.08) ${deg}deg)`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px", position: "relative" }}>
          <div style={{ position: "absolute", width: 92, height: 92, background: "#0A1428", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
            <div style={{ fontSize: 28, fontWeight: 900, color: "#00C8FF", lineHeight: 1 }}>{speed}</div>
            <div style={{ fontSize: 10, color: "rgba(255,255,255,.5)" }}>Mbps</div>
          </div>
        </div>
        <div style={{ fontSize: 12, color: "rgba(255,255,255,.7)", marginBottom: 14 }}>下行速率 · 延迟 {testing ? "…" : "12"}ms</div>
        <div style={{ display: "flex", gap: 10, justifyContent: "center" }}>
          <button onClick={runTest} style={{ background: testing ? "rgba(255,255,255,.1)" : "#0055FF", border: "none", color: "#fff", borderRadius: 8, padding: "9px 20px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
            {testing ? "⏳ 测速中…" : "🚀 重新测速"}
          </button>
          <button onClick={() => onToast("已生成对比报告")} style={{ background: "rgba(255,255,255,.1)", border: "1px solid rgba(255,255,255,.25)", color: "#fff", borderRadius: 8, padding: "9px 20px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
            📊 对比报告
          </button>
        </div>
      </div>

      <Card>
        <CardTitle icon="🔍">营销诊断工具</CardTitle>
        {[
          { icon: "📊", title: "套餐对比计算器", desc: "输入用户套餐，秒算省钱金额，当场说服" },
          { icon: "📡", title: "网络覆盖检测", desc: "当前位置5G/光纤覆盖情况，FTTR适配性一键查" },
          { icon: "⚡", title: "宽带满速检测", desc: "给用户测速截图，与竞品横向对比，制造转机" },
          { icon: "🔌", title: "入网质量报告", desc: "生成可分享的网络诊断报告，增加用户信任感" },
        ].map((s, i) => (
          <div key={i} onClick={() => onToast(`打开${s.title}`)} style={{ background: "#FAFBFF", border: "1px solid #DDE6F8", borderRadius: 10, padding: "10px 12px", marginBottom: 8, cursor: "pointer", display: "flex", gap: 8 }}>
            <span style={{ fontSize: 20, flexShrink: 0 }}>{s.icon}</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#0A1428", marginBottom: 3 }}>{s.title}</div>
              <div style={{ fontSize: 11, color: "#4A5568", lineHeight: 1.4 }}>{s.desc}</div>
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <CardTitle icon="📍">当前地推位置</CardTitle>
        <div style={{ background: "#F0F4FF", borderRadius: 10, padding: 12, fontSize: 12, color: "#4A5568", lineHeight: 1.9 }}>
          <div>📍 位置：阳光苑小区3号楼附近</div>
          <div>📶 信号：5G 强覆盖（-78dBm）</div>
          <div>🏘️ 网格：城南区2网格</div>
          <div>👥 预计异网用户：约 120 户</div>
        </div>
      </Card>
    </div>
  );
}

function ReportPanel({ users, scene, onToast }) {
  const [report, setReport] = useState("");
  const [loading, setLoading] = useState(false);

  const today = users.filter(u => new Date(u.createdAt).toDateString() === new Date().toDateString());
  const urgent = today.filter(u => u.tags.includes("expire"));

  const genReport = async () => {
    setLoading(true);
    setReport("");
    const r = await callClaude(
      `请生成一份基层网格员今日营销日报，格式为微信群汇报风格，简洁、有数据。数据如下：
- 营销场景：${scene.name}
- 接触用户：${today.length * 3 + 5} 人
- 异网用户收集：${today.length} 人
- 宽带到期紧急跟进：${urgent.length} 人
- 企微加粉：${today.filter(u => u.tags.includes("wecom")).length} 人
- 重点客户：${today.slice(0, 2).map(u => u.name).join("、") || "无"}
- 明日计划：继续推进到期用户转化，重点跟进高意向客户

要求：200字以内，分条目，有emoji，适合复制粘贴到群里汇报。`,
      "你是一名基层电信一线员工，每天要向主管汇报营销成果，语气积极务实，格式简洁。"
    );
    setReport(r);
    setLoading(false);
  };

  return (
    <div style={{ padding: 16, paddingBottom: 24 }}>
      <Card>
        <CardTitle icon="📝">今日日报生成</CardTitle>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 14 }}>
          {[
            { label: "接触总人数", val: today.length * 3 + 5 },
            { label: "异网收集", val: today.length },
            { label: "紧急跟进", val: urgent.length },
            { label: "企微加粉", val: today.filter(u => u.tags.includes("wecom")).length },
          ].map((s, i) => (
            <div key={i} style={{ background: "#F0F4FF", borderRadius: 10, padding: "10px 12px", border: "1px solid #DDE6F8" }}>
              <div style={{ fontSize: 10, color: "#8FA0BB", marginBottom: 2 }}>{s.label}</div>
              <div style={{ fontSize: 22, fontWeight: 900, color: "#0055FF" }}>{s.val}</div>
            </div>
          ))}
        </div>
        {(report || loading) && (
          <div style={{ background: "#F8FAFF", border: "1px solid #DDE6F8", borderRadius: 10, padding: 12, fontSize: 13, lineHeight: 1.7, marginBottom: 12, whiteSpace: "pre-wrap", color: "#0A1428" }}>
            {loading ? "⏳ AI生成日报中…" : report}
          </div>
        )}
        <div style={{ display: "flex", gap: 8 }}>
          <Btn variant="primary" onClick={genReport} disabled={loading}>{loading ? "⏳ 生成中…" : "✨ AI生成日报"}</Btn>
          {report && <Btn variant="outline" sm onClick={() => onToast("日报已复制")} style={{ flexShrink: 0 }}>复制</Btn>}
        </div>
      </Card>

      <Card>
        <CardTitle icon="📈">本月累计</CardTitle>
        <ProgressBar label="月度收集目标" val={users.length} max={300} color="#0055FF" />
        <ProgressBar label="月度签约目标" val={Math.floor(users.length * 0.3)} max={80} color="#07C160" />
        <ProgressBar label="企微加粉目标" val={users.filter(u => u.tags.includes("wecom")).length + 247} max={500} color="#FF8C00" />
      </Card>
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("board");
  const [scene, setScene] = useState(SCENES[0]);
  const [users, setUsers] = useState([]);
  const [toast, setToast] = useState("");
  const [showSceneModal, setShowSceneModal] = useState(false);
  const toastTimer = useRef(null);

  useEffect(() => {
    (async () => {
      const u = await dbGet(KEYS.users);
      if (u) setUsers(u);
      const s = await dbGet(KEYS.scene);
      if (s) setScene(SCENES.find(x => x.id === s) || SCENES[0]);
    })();
  }, []);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2200);
  }, []);

  const saveUser = async (user) => {
    const next = [user, ...users];
    setUsers(next);
    await dbSet(KEYS.users, next);
    setTimeout(() => setTab("ai"), 1200);
  };

  const deleteUser = async (id) => {
    const next = users.filter(u => u.id !== id);
    setUsers(next);
    await dbSet(KEYS.users, next);
    showToast("已删除");
  };

  const selectScene = async (s) => {
    setScene(s);
    await dbSet(KEYS.scene, s.id);
    setShowSceneModal(false);
    showToast(`✅ 已切换至「${s.name}」场景`);
  };

  const TABS = [
    { id: "board", icon: "📊", label: "看板" },
    { id: "collect", icon: "📋", label: "收集", badge: users.filter(u => new Date(u.createdAt).toDateString() === new Date().toDateString()).length },
    { id: "ai", icon: "🤖", label: "AI建议" },
    { id: "wecom", icon: "💬", label: "企微" },
    { id: "expire", icon: "📅", label: "到期" },
  ];

  const panelMap = {
    board: <BoardPanel users={users} scene={scene} onToast={showToast} onSwitch={setTab} />,
    collect: <CollectPanel users={users} onSave={saveUser} onToast={showToast} onDelete={deleteUser} />,
    ai: <AIPanel users={users} onToast={showToast} />,
    wecom: <WecomPanel users={users} onToast={showToast} />,
    expire: <ExpirePanel users={users} onToast={showToast} />,
    speed: <SpeedPanel onToast={showToast} />,
    report: <ReportPanel users={users} scene={scene} onToast={showToast} />,
  };

  const now = new Date();
  const timeStr = now.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false });

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", background: "linear-gradient(135deg,#C8D8FF,#E8EEFF)", fontFamily: "'Noto Sans SC',sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500;700;900&display=swap');
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes spin { to{transform:rotate(360deg)} }
        * { box-sizing:border-box; -webkit-tap-highlight-color:transparent; }
        input,select { transition:border-color .2s; }
        input:focus,select:focus { border-color:#0055FF !important; background:#fff !important; outline:none; }
        button:active { transform:scale(.96) !important; }
      `}</style>

      <div style={S.phone}>
        {/* Status bar */}
        <div style={S.statusBar}>
          <span style={{ color: "#fff", fontSize: 15, fontWeight: 700 }}>{timeStr}</span>
          <span style={{ color: "rgba(255,255,255,.8)", fontSize: 12 }}>📶 🔋</span>
        </div>

        {/* App header */}
        <div style={{ background: "linear-gradient(135deg,#0033CC,#0055FF 60%,#0088FF)", padding: "10px 20px 14px", flexShrink: 0, position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", right: -30, top: -30, width: 140, height: 140, background: "rgba(255,255,255,.06)", borderRadius: "50%" }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <div>
              <div style={{ color: "#fff", fontSize: 16, fontWeight: 700 }}>🗺️ 基层异网营销助手</div>
              <div style={{ color: "rgba(255,255,255,.75)", fontSize: 11, marginTop: 2, display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: "50%", background: "#00D68F", animation: "spin 2s ease infinite" }} />
                今日在线 · {scene.name}模式
              </div>
            </div>
            <div onClick={() => setShowSceneModal(true)} style={{ width: 36, height: 36, background: "rgba(255,255,255,.2)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, cursor: "pointer", border: "2px solid rgba(255,255,255,.3)" }}>{scene.icon}</div>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            {SCENES.slice(0, 4).map(s => (
              <span key={s.id} onClick={() => selectScene(s)} style={{ fontSize: 10, padding: "3px 10px", borderRadius: 20, cursor: "pointer", fontWeight: 600, background: scene.id === s.id ? "rgba(0,200,255,.35)" : "rgba(255,255,255,.15)", color: "#fff", border: `1px solid ${scene.id === s.id ? "rgba(0,200,255,.6)" : "rgba(255,255,255,.25)"}` }}>{s.name}</span>
            ))}
          </div>
        </div>

        {/* Panel */}
        <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", WebkitOverflowScrolling: "touch" }}>
          <div style={{ animation: "fadeUp .3s ease" }}>
            {panelMap[tab] || panelMap.board}
          </div>
        </div>

        {/* Tab bar */}
        <div style={{ height: 64, background: "#fff", display: "flex", borderTop: "1px solid #DDE6F8", flexShrink: 0, paddingBottom: 8 }}>
          {TABS.map(t => (
            <div key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, cursor: "pointer", color: tab === t.id ? "#0055FF" : "#8FA0BB", fontSize: 10, fontWeight: 600, position: "relative" }}>
              <span style={{ fontSize: 22, transition: "transform .2s", transform: tab === t.id ? "scale(1.1)" : "scale(1)" }}>{t.icon}</span>
              <span>{t.label}</span>
              {t.badge > 0 && <span style={{ position: "absolute", top: 4, right: "18%", background: "#FF3B5C", color: "#fff", fontSize: 9, fontWeight: 700, width: 16, height: 16, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>{t.badge}</span>}
            </div>
          ))}
        </div>

        {/* Toast */}
        <Toast msg={toast} />

        {/* Scene modal */}
        {showSceneModal && (
          <div onClick={() => setShowSceneModal(false)} style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.5)", display: "flex", alignItems: "flex-end", zIndex: 200 }}>
            <div onClick={e => e.stopPropagation()} style={{ background: "#fff", borderRadius: "24px 24px 0 0", padding: 20, width: "100%" }}>
              <div style={{ width: 40, height: 4, background: "#DDE6F8", borderRadius: 2, margin: "0 auto 16px" }} />
              <div style={{ fontSize: 16, fontWeight: 700, color: "#0A1428", marginBottom: 14 }}>切换营销场景</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {SCENES.map(s => (
                  <div key={s.id} onClick={() => selectScene(s)} style={{ border: `1.5px solid ${scene.id === s.id ? "#0055FF" : "#DDE6F8"}`, background: scene.id === s.id ? "#E8F0FF" : "#fff", borderRadius: 10, padding: "12px", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontSize: 22 }}>{s.icon}</span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: scene.id === s.id ? "#0055FF" : "#0A1428" }}>{s.name}</span>
                  </div>
                ))}
              </div>
              <div style={{ height: 14 }} />
              <Btn variant="outline" onClick={() => setShowSceneModal(false)}>取消</Btn>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
