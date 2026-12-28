import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  Download,
  Search,
  MessageCircle,
  Mail,
  Instagram,
  Facebook,
  ClipboardList,
  Loader2,
  RefreshCw,
  X,
  LogOut,
  ShieldCheck,
  Users,
} from "lucide-react";
import { trpc } from "@/lib/trpc";
import { startLogin } from "@/const";
import {
  isStaff,
  statusLabels,
  inquiryStatuses,
  whatsappLink,
  instagramLink,
  safeFacebook,
  money,
  services,
  type InquiryStatus,
} from "@shared/travel";
import { Wordmark } from "@/components/Site";

export default function Admin() {
  const auth = trpc.auth.me.useQuery(undefined, { retry: false });
  const staff = isStaff(auth.data);
  const list = trpc.inquiries.list.useQuery(undefined, {
    enabled: staff,
    retry: false,
  });
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const notes = trpc.inquiries.notes.useQuery(
    { id: selected ?? 0 },
    { enabled: staff && !!selected, retry: false }
  );
  const update = trpc.inquiries.update.useMutation({
    onSuccess: () => {
      list.refetch();
      setMessage("状态已更新");
    },
    onError: e => setMessage(e.message),
  });
  const add = trpc.inquiries.addNote.useMutation({
    onSuccess: () => {
      setNote("");
      notes.refetch();
      setMessage("备注已保存");
    },
    onError: e => setMessage(e.message),
  });
  const logout = trpc.auth.logout.useMutation({
    onSuccess: () => {
      auth.refetch();
    },
  });
  const items = list.data ?? [];
  const filtered = items.filter(
    o =>
      (status === "all" || o.status === status) &&
      `${o.reference} ${o.name} ${o.country} ${o.email} ${o.whatsapp}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );
  const order = items.find(o => o.id === selected);
  const csv = () => {
    const cell = (v: unknown) => {
      let s = String(v ?? "");
      if (/^[\s]*[=+@-]/.test(s)) s = "'" + s;
      return `"${s.replaceAll('"', '""')}"`;
    };
    const rows = [
      [
        "需求编号",
        "姓名",
        "来源国家",
        "邮箱",
        "WhatsApp",
        "Instagram",
        "Facebook",
        "状态",
        "旅行天数",
        "推荐天数",
        "建议路线",
        "人数",
        "示例预算USD",
        "创建时间",
      ],
      ...filtered.map(o => [
        o.reference,
        o.name,
        o.country,
        o.email,
        o.whatsapp,
        o.instagram,
        o.facebook,
        statusLabels[o.status as InquiryStatus],
        o.config.days,
        o.config.recommendedDays ?? "",
        (o.config.itinerary ?? []).map(stop => stop.title).join(" → "),
        o.config.adults + o.config.children,
        o.estimate.total,
        new Date(o.createdAt).toISOString(),
      ]),
    ];
    const blob = new Blob(
      ["\ufeff" + rows.map(r => r.map(cell).join(",")).join("\r\n")],
      { type: "text/csv;charset=utf-8;" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nano-requests-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setMessage(
      `已导出当前筛选的 ${filtered.length} 条需求，请妥善保管客户资料。`
    );
  };
  return (
    <div className="admin-page">
      <header className="admin-header">
        <Wordmark />
        <div>
          <Link href="/" className="text-link">
            <ArrowLeft size={16} />
            游客网站
          </Link>
          {auth.data && (
            <button
              className="text-link"
              onClick={() => logout.mutate()}
              disabled={logout.isPending}
            >
              <LogOut size={16} />
              退出登录
            </button>
          )}
        </div>
      </header>
      {auth.isLoading ? (
        <div className="admin-gate">
          <Loader2 className="spin" />
          <p>正在验证团队身份…</p>
        </div>
      ) : !staff ? (
        <div className="admin-gate">
          <ShieldCheck size={45} />
          <span className="eyebrow">NANO 团队工作台</span>
          <h1>{auth.data ? "此账号没有团队权限" : "登录，开始跟进旅行需求"}</h1>
          <p>
            客户联系方式与订单资料仅对已授权团队开放。
            <br />
            站点管理员或经过验证的项目团队成员可以访问。
          </p>
          {auth.error && <p role="alert">身份验证暂时不可用，请重试。</p>}
          {!auth.data ? (
            <button
              className="button green"
              onClick={() => {
                try {
                  startLogin();
                } catch {
                  setMessage("登录尚未配置，请在网站设置中检查认证配置。");
                }
              }}
            >
              使用 Manus 账号登录 <ArrowLeft size={16} />
            </button>
          ) : (
            <button className="button outline" onClick={() => logout.mutate()}>
              切换团队账号
            </button>
          )}
          <button className="text-link" onClick={() => auth.refetch()}>
            重新验证 <RefreshCw size={15} />
          </button>
          {message && <p role="status">{message}</p>}
          <p className="fine-print">
            请使用被授权的团队身份。普通游客账号无法读取客户需求。
          </p>
        </div>
      ) : (
        <main className="admin-main">
          <div className="admin-title">
            <div>
              <span className="eyebrow">NANO 团队工作台</span>
              <h1>旅行需求</h1>
              <p>
                你好，{auth.data?.name || "团队成员"}
                。从一次对话开始，规划一段好旅程。
              </p>
            </div>
            <button
              className="button outline"
              onClick={csv}
              disabled={!filtered.length}
            >
              <Download size={17} />
              导出当前结果
            </button>
          </div>
          <div className="admin-stats">
            {[
              ["全部需求", items.length],
              ["待联系", items.filter(o => o.status === "new").length],
              ["已报价", items.filter(o => o.status === "quoted").length],
              ["已成交", items.filter(o => o.status === "won").length],
            ].map(([t, n]) => (
              <div key={t}>
                <span>{t}</span>
                <strong>{n}</strong>
              </div>
            ))}
          </div>
          <div className="admin-controls">
            <label>
              <Search size={18} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="搜索姓名、编号或联系方式"
              />
            </label>
            <select
              aria-label="筛选状态"
              value={status}
              onChange={e => setStatus(e.target.value)}
            >
              <option value="all">全部状态</option>
              {inquiryStatuses.map(s => (
                <option key={s} value={s}>
                  {statusLabels[s]}
                </option>
              ))}
            </select>
            <button
              className="icon-button"
              onClick={() => list.refetch()}
              aria-label="刷新需求"
            >
              <RefreshCw size={18} />
            </button>
          </div>
          {message && (
            <div className="admin-message" role="status">
              {message}
              <button aria-label="关闭提示" onClick={() => setMessage("")}>
                <X size={14} />
              </button>
            </div>
          )}
          {list.isLoading ? (
            <div className="admin-empty">
              <Loader2 className="spin" />
              <p>正在加载需求…</p>
            </div>
          ) : list.error ? (
            <div className="admin-empty" role="alert">
              <h2>需求暂时加载失败</h2>
              <p>{list.error.message}</p>
              <button onClick={() => list.refetch()} className="button outline">
                重试
              </button>
            </div>
          ) : !filtered.length ? (
            <div className="admin-empty">
              <ClipboardList size={44} />
              <h2>
                {items.length ? "没有匹配的需求" : "下一段旅程，从这里开始"}
              </h2>
              <p>
                {items.length
                  ? "试试其他关键词或状态。"
                  : "游客提交的真实旅行需求会出现在这里。当前没有示例订单。"}
              </p>
              <Link href="/plan" className="text-link">
                查看游客规划页面 <ArrowLeft size={15} />
              </Link>
            </div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>客户 / 编号</th>
                    <th>旅行计划</th>
                    <th>联系方式</th>
                    <th>状态</th>
                    <th>示例预算</th>
                    <th>提交日期</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(o => (
                    <tr key={o.id}>
                      <td>
                        <strong>{o.name}</strong>
                        <small>
                          {o.reference} · {o.country}
                        </small>
                      </td>
                      <td>
                        {o.config.days} 天 ·{" "}
                        {o.config.adults + o.config.children} 人
                        <small>
                          建议 {o.config.recommendedDays ?? "—"} 天
                          {" · "}
                          {o.config.profile === "longstay"
                            ? "长住旅居"
                            : o.config.profile === "multigeneration"
                              ? "多代家庭"
                              : o.config.profile === "family"
                                ? "家庭游"
                                : "自然探索"}
                        </small>
                      </td>
                      <td>
                        {o.whatsapp || o.email}
                        <small>{o.whatsapp && o.email}</small>
                      </td>
                      <td>
                        <span className={`status-pill ${o.status}`}>
                          {statusLabels[o.status as InquiryStatus]}
                        </span>
                      </td>
                      <td>
                        {money(o.estimate.total)}
                        <small>示例 · 非最终报价</small>
                      </td>
                      <td>
                        {new Date(o.createdAt).toLocaleDateString("zh-CN")}
                      </td>
                      <td>
                        <button
                          className="text-link"
                          onClick={() => {
                            setSelected(o.id);
                            setMessage("");
                          }}
                        >
                          查看 →
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="fine-print table-foot">
                显示最近最多500条需求；导出仅包含当前筛选结果。
              </p>
            </div>
          )}
        </main>
      )}
      {staff && order && (
        <div className="admin-modal-backdrop" onClick={() => setSelected(null)}>
          <section
            className="admin-detail"
            role="dialog"
            aria-modal="true"
            aria-label="旅行需求详情"
            onClick={e => e.stopPropagation()}
          >
            <div className="detail-heading">
              <div>
                <span className="eyebrow">{order.reference}</span>
                <h2>{order.name}</h2>
                <p>
                  {order.country} ·{" "}
                  {new Date(order.createdAt).toLocaleString("zh-CN")}
                </p>
              </div>
              <button
                className="icon-button"
                onClick={() => setSelected(null)}
                aria-label="关闭详情"
              >
                <X />
              </button>
            </div>
            <label className="field">
              <span>跟进状态</span>
              <select
                value={order.status}
                onChange={e =>
                  update.mutate({
                    id: order.id,
                    status: e.target.value as InquiryStatus,
                  })
                }
                disabled={update.isPending}
              >
                {inquiryStatuses.map(s => (
                  <option key={s} value={s}>
                    {statusLabels[s]}
                  </option>
                ))}
              </select>
            </label>
            <h3>联系客户</h3>
            <div className="customer-contact">
              {order.whatsapp && whatsappLink(order.whatsapp) && (
                <a
                  href={whatsappLink(
                    order.whatsapp,
                    `Hello ${order.name}, this is Nano Travel Planning about request ${order.reference}.`
                  )!}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle size={16} />
                  WhatsApp
                </a>
              )}
              {order.email && (
                <a
                  href={`mailto:${encodeURIComponent(order.email)}?subject=${encodeURIComponent(`Nano travel request ${order.reference}`)}`}
                >
                  <Mail size={16} />
                  邮件
                </a>
              )}
              {order.instagram && instagramLink(order.instagram) && (
                <a
                  href={instagramLink(order.instagram)!}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Instagram size={16} />
                  Instagram
                </a>
              )}
              {order.facebook && safeFacebook(order.facebook) && (
                <a
                  href={safeFacebook(order.facebook)!}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Facebook size={16} />
                  Facebook
                </a>
              )}
            </div>
            <p className="fine-print">
              {order.email} {order.whatsapp}
              <br />
              社交链接仅打开客户资料，不自动发送消息。
            </p>
            <h3>旅行需求</h3>
            <dl className="detail-grid">
              <div>
                <dt>日期与天数</dt>
                <dd>
                  {order.config.startDate || "日期待定"} · {order.config.days}天
                </dd>
              </div>
              <div>
                <dt>同行人员</dt>
                <dd>
                  {order.config.adults}成人（含{order.config.seniors}长者）+{" "}
                  {order.config.children}儿童
                </dd>
              </div>
              <div>
                <dt>儿童年龄</dt>
                <dd>{order.config.childAges.join("、") || "无"}</dd>
              </div>
              <div>
                <dt>住宿与房间</dt>
                <dd>
                  {order.config.accommodation} · {order.config.rooms}间
                </dd>
              </div>
              <div>
                <dt>导游</dt>
                <dd>
                  {order.config.language} · {order.config.guideDays}天
                </dd>
              </div>
              <div>
                <dt>车辆</dt>
                <dd>
                  {order.config.vehicle === "auto"
                    ? "推荐车型"
                    : order.config.vehicle}{" "}
                  · {order.config.transportDays}天
                </dd>
              </div>
            </dl>
            <p>
              <strong>目的地：</strong>
              {order.config.destinations.join(" / ") || "待商议"}
            </p>
            <h3>所选景点生成的建议路线</h3>
            <p className="admin-route-summary">
              实际行程 {order.config.days} 天 · 推荐
              {" "}{order.config.recommendedDays ?? "—"} 天
            </p>
            {(order.config.itinerary ?? []).length > 0 ? (
              <ol className="admin-itinerary">
                {(order.config.itinerary ?? []).map(stop => (
                  <li key={`${stop.id}-${stop.startDay}`}>
                    <span>
                      {stop.days === 1
                        ? `第 ${stop.startDay} 天`
                        : `第 ${stop.startDay}–${stop.startDay + stop.days - 1} 天`}
                    </span>
                    <div>
                      <strong>{stop.title}</strong>
                      <small>{stop.summary}</small>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="fine-print">该旧需求未保存路线快照。</p>
            )}
            <p>
              <strong>住宿偏好：</strong>
              {order.config.stayPreferences.join(" / ") || "未填写"}
            </p>
            <p>
              <strong>服务：</strong>
              {order.config.services
                .map(s => services.find(x => x.id === s)?.zh)
                .join("、")}
            </p>
            <h3>示例预算快照</h3>
            <div className="detail-budget">
              {order.estimate.lines.map(l => (
                <div key={l.id}>
                  <span>
                    {services.find(s => s.id === l.id)?.zh} · {l.quantity} ×{" "}
                    {money(l.rate)}
                  </span>
                  <strong>{money(l.amount)}</strong>
                </div>
              ))}
              <div>
                <strong>USD 示例总额</strong>
                <strong>{money(order.estimate.total)}</strong>
              </div>
            </div>
            <p className="fine-print">服务端保存的示例估算，不是最终报价。</p>
            <h3>客户补充需求</h3>
            <p className="customer-notes">{order.notes || "未填写"}</p>
            <h3>跟进备注</h3>
            <label className="field">
              <textarea
                rows={3}
                value={note}
                onChange={e => setNote(e.target.value)}
                maxLength={2000}
                placeholder="记录沟通结果与下一步安排…"
              />
            </label>
            <button
              className="button green"
              onClick={() => add.mutate({ id: order.id, text: note })}
              disabled={!note.trim() || add.isPending}
            >
              {add.isPending ? "保存中…" : "保存备注"}
            </button>
            {notes.error && <p role="alert">备注暂时加载失败。</p>}
            <div className="note-list">
              {notes.data?.map(n => (
                <div key={n.id}>
                  <strong>
                    {n.authorName || "团队成员"}
                    <small>
                      {new Date(n.createdAt).toLocaleString("zh-CN")}
                    </small>
                  </strong>
                  <p>{n.text}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
