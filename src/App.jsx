import React, { useState, useEffect } from "react";
import {
  Trash2,
  Copy,
  ExternalLink,
  Plus,
  Search,
  BarChart2,
  Link2,
} from "lucide-react";

// Mock API — Replace later with backend API endpoints
const API = {
  async createLink(data) {
    const links = JSON.parse(localStorage.getItem("links") || "[]");

    if (links.some((l) => l.code === data.code)) {
      throw { status: 409, message: "Short code already exists" };
    }

    const newLink = {
      id: Date.now().toString(),
      code: data.code,
      targetUrl: data.targetUrl,
      clicks: 0,
      lastClicked: null,
      createdAt: new Date().toISOString(),
    };

    links.push(newLink);
    localStorage.setItem("links", JSON.stringify(links));
    return newLink;
  },

  async getLinks() {
    return JSON.parse(localStorage.getItem("links") || "[]");
  },

  async getLink(code) {
    const links = JSON.parse(localStorage.getItem("links") || "[]");
    return links.find((l) => l.code === code);
  },

  async deleteLink(code) {
    const links = JSON.parse(localStorage.getItem("links") || "[]");
    const filtered = links.filter((l) => l.code !== code);
    localStorage.setItem("links", JSON.stringify(filtered));
  },

  async redirect(code) {
    const links = JSON.parse(localStorage.getItem("links") || "[]");
    const link = links.find((l) => l.code === code);

    if (!link) throw { status: 404 };

    link.clicks += 1;
    link.lastClicked = new Date().toISOString();
    localStorage.setItem("links", JSON.stringify(links));

    return link;
  },
};

// MAIN APP ————————————————————————————————————————————
export default function TinyLinkApp() {
  const [page, setPage] = useState("dashboard");
  const [selectedCode, setSelectedCode] = useState(null);
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLinks();
  }, []);

  const loadLinks = async () => {
    setLoading(true);
    const data = await API.getLinks();
    setLinks(data);
    setLoading(false);
  };

  const handleViewStats = (code) => {
    setSelectedCode(code);
    setPage("stats");
  };

  const handleRedirect = async (code) => {
    try {
      const link = await API.redirect(code);
      window.open(link.targetUrl, "_blank");
      await loadLinks();
    } catch (err) {
      alert(err.status === 404 ? "Link not found" : "Redirect error");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Header page={page} setPage={setPage} setSelectedCode={setSelectedCode} />

      <main className="container mx-auto px-4 py-8 max-w-6xl">
        {page === "dashboard" && (
          <Dashboard
            links={links}
            loading={loading}
            onRefresh={loadLinks}
            onViewStats={handleViewStats}
            onRedirect={handleRedirect}
          />
        )}

        {page === "stats" && selectedCode && (
          <StatsPage code={selectedCode} onBack={() => setPage("dashboard")} />
        )}

        {page === "health" && <HealthPage />}
      </main>
    </div>
  );
}

// HEADER ——————————————————————————————————————————————
function Header({ page, setPage, setSelectedCode }) {
  return (
    <header className="bg-white shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-4 py-4 max-w-6xl">
        <div className="flex items-center justify-between">
          <div
            className="flex items-center gap-2 cursor-pointer"
            onClick={() => {
              setPage("dashboard");
              setSelectedCode(null);
            }}
          >
            <Link2 className="w-7 h-7 text-indigo-600" />
            <h1 className="text-2xl font-bold text-gray-800">TinyLink</h1>
          </div>

          <nav className="flex gap-3">
            <button
              onClick={() => setPage("dashboard")}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                page === "dashboard"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              Dashboard
            </button>

            <button
              onClick={() => setPage("health")}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                page === "health"
                  ? "bg-indigo-600 text-white shadow"
                  : "text-gray-700 hover:bg-gray-100"
              }`}
            >
              Health
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}

// DASHBOARD ——————————————————————————————————————————————
function Dashboard({ links, loading, onRefresh, onViewStats, onRedirect }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const filteredLinks = links.filter(
    (l) =>
      l.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      l.targetUrl.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold text-gray-800">Your Links</h2>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-3 rounded-xl hover:bg-indigo-700 transition shadow-lg hover:shadow-xl"
        >
          <Plus className="w-5 h-5" />
          Create Link
        </button>
      </div>

      {/* Content Box */}
      <div className="bg-white rounded-xl shadow-lg p-4">
        <div className="flex items-center gap-2 mb-4 bg-gray-50 px-4 py-2 border rounded-lg shadow-inner">
          <Search className="w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search by short code or URL..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 bg-transparent px-2 py-1 focus:outline-none"
          />
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-gray-500 mt-4">Loading links...</p>
          </div>
        ) : filteredLinks.length === 0 ? (
          <EmptyState
            onAdd={() => setShowAddModal(true)}
            hasLinks={links.length > 0}
          />
        ) : (
          <LinksTable
            links={filteredLinks}
            onRefresh={onRefresh}
            onViewStats={onViewStats}
            onRedirect={onRedirect}
          />
        )}
      </div>

      {showAddModal && (
        <AddLinkModal
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            onRefresh();
          }}
        />
      )}
    </div>
  );
}

// EMPTY STATE ——————————————————————————————————————————
function EmptyState({ onAdd, hasLinks }) {
  return (
    <div className="text-center py-14">
      <Link2 className="w-20 h-20 text-gray-300 mx-auto mb-4" />
      <h3 className="text-xl font-semibold text-gray-700 mb-2">
        {hasLinks ? "No links found" : "No links yet"}
      </h3>
      <p className="text-gray-500 mb-6">
        {hasLinks
          ? "Try a different search term"
          : "Create your first short link to begin"}
      </p>

      {!hasLinks && (
        <button
          onClick={onAdd}
          className="bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 transition"
        >
          Create Your First Link
        </button>
      )}
    </div>
  );
}

// TABLE ————————————————————————————————————————————————
function LinksTable({ links, onRefresh, onViewStats, onRedirect }) {
  const [sortField, setSortField] = useState("createdAt");
  const [sortOrder, setSortOrder] = useState("desc");

  const sorted = [...links].sort((a, b) => {
    if (sortField === "clicks") {
      return sortOrder === "asc" ? a.clicks - b.clicks : b.clicks - a.clicks;
    }

    const aVal = a[sortField] || "";
    const bVal = b[sortField] || "";

    return sortOrder === "asc"
      ? aVal.toString().localeCompare(bVal.toString())
      : bVal.toString().localeCompare(aVal.toString());
  });

  const toggleSort = (field) => {
    setSortField(field);
    setSortOrder(sortOrder === "asc" ? "desc" : "asc");
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert("Copied!");
  };

  const deleteLink = async (code) => {
    if (!confirm("Delete this link?")) return;
    await API.deleteLink(code);
    onRefresh();
  };

  return (
    <div className="overflow-x-auto rounded-lg border bg-white shadow">
      <table className="w-full">
        <thead className="bg-gray-100 border-b">
          <tr>
            <Th onClick={() => toggleSort("code")} field="code" sortField={sortField} sortOrder={sortOrder}>
              Short Code
            </Th>

            <Th>No Sort</Th>

            <Th onClick={() => toggleSort("clicks")} field="clicks" sortField={sortField} sortOrder={sortOrder}>
              Clicks
            </Th>

            <Th onClick={() => toggleSort("lastClicked")} field="lastClicked" sortField={sortField} sortOrder={sortOrder}>
              Last Clicked
            </Th>

            <th className="px-4 py-2 text-right font-semibold text-gray-700">
              Actions
            </th>
          </tr>
        </thead>

        <tbody className="divide-y">
          {sorted.map((link) => (
            <tr key={link.id} className="hover:bg-gray-50">
              <td className="px-4 py-3 flex gap-2 items-center">
                <code className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded">
                  {link.code}
                </code>
                <Copy
                  className="w-4 h-4 text-gray-500 hover:text-indigo-600 cursor-pointer"
                  onClick={() =>
                    copyToClipboard(`${window.location.origin}/${link.code}`)
                  }
                />
              </td>

              <td className="px-4 py-3">
                <span className="truncate block max-w-xs">{link.targetUrl}</span>
              </td>

              <td className="px-4 py-3">{link.clicks}</td>

              <td className="px-4 py-3 text-gray-500">
                {link.lastClicked
                  ? new Date(link.lastClicked).toLocaleString()
                  : "Never"}
              </td>

              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  <BarChart2
                    className="w-5 h-5 text-indigo-600 cursor-pointer hover:text-indigo-800"
                    onClick={() => onViewStats(link.code)}
                  />
                  <ExternalLink
                    className="w-5 h-5 text-gray-600 cursor-pointer hover:text-indigo-600"
                    onClick={() => onRedirect(link.code)}
                  />
                  <Trash2
                    className="w-5 h-5 text-red-500 cursor-pointer hover:text-red-700"
                    onClick={() => deleteLink(link.code)}
                  />
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Table header component
function Th({ children, onClick, field, sortField, sortOrder }) {
  return (
    <th
      className={`px-4 py-2 text-left font-semibold text-gray-700 ${
        onClick ? "cursor-pointer hover:bg-gray-200" : ""
      }`}
      onClick={onClick}
    >
      {children}{" "}
      {sortField === field && (sortOrder === "asc" ? "↑" : "↓")}
    </th>
  );
}

// ADD LINK MODAL ——————————————————————————————————————————
function AddLinkModal({ onClose, onSuccess }) {
  const [targetUrl, setTargetUrl] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [urlError, setUrlError] = useState("");
  const [codeError, setCodeError] = useState("");

  const generateCode = () =>
    [...Array(6)]
      .map(
        () =>
          "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[
            Math.floor(Math.random() * 62)
          ]
      )
      .join("");

  const validateCode = (c) => /^[A-Za-z0-9]{6,8}$/.test(c);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      setUrlError("Enter valid URL (must start with http:// or https://)");
      return;
    }

    const code = customCode || generateCode();

    if (!validateCode(code)) {
      setCodeError("Code must be 6–8 characters (letters & numbers only)");
      return;
    }

    setLoading(true);
    try {
      await API.createLink({ code, targetUrl });
      onSuccess();
    } catch (err) {
      setCodeError("Short code already exists. Try another.");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl p-6 max-w-md w-full border">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">
          Create Short Link
        </h2>

        <form className="space-y-4" onSubmit={handleSubmit}>
          {/* URL */}
          <div>
            <label className="font-medium mb-1 block">Target URL *</label>
            <input
              type="text"
              value={targetUrl}
              onChange={(e) => {
                setTargetUrl(e.target.value);
                setUrlError("");
              }}
              className="w-full px-4 py-2 border rounded-lg focus:ring-indigo-500 focus:ring-2"
              placeholder="https://example.com/page"
            />
            {urlError && (
              <p className="text-red-500 text-sm mt-1">{urlError}</p>
            )}
          </div>

          {/* Code */}
          <div>
            <label className="font-medium mb-1 block">
              Custom Short Code (optional)
            </label>
            <input
              type="text"
              value={customCode}
              maxLength={8}
              onChange={(e) => {
                setCustomCode(e.target.value);
                setCodeError("");
              }}
              className="w-full px-4 py-2 border rounded-lg focus:ring-indigo-500 focus:ring-2"
              placeholder="mycode"
            />
            {codeError && (
              <p className="text-red-500 text-sm mt-1">{codeError}</p>
            )}
            <p className="text-xs text-gray-500">
              Leave blank to auto-generate (6–8 chars).
            </p>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              className="flex-1 border px-4 py-2 rounded-lg hover:bg-gray-100"
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-40"
            >
              {loading ? "Creating..." : "Create Link"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// HEALTH PAGE ——————————————————————————————————————————
function HealthPage() {
  const [health, setHealth] = useState({
    ok: true,
    version: "1.0.0",
    uptime: 0,
    timestamp: new Date().toISOString(),
  });

  useEffect(() => {
    const t = setInterval(() => {
      setHealth((prev) => ({
        ...prev,
        uptime: prev.uptime + 1,
        timestamp: new Date().toISOString(),
      }));
    }, 1000);

    return () => clearInterval(t);
  }, []);

  const format = (s) =>
    `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m ${
      s % 60
    }s`;

  return (
    <div className="max-w-xl mx-auto bg-white rounded-xl shadow-lg p-8 border">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">System Health</h2>

      <InfoRow label="Status" value={health.ok ? "✓ OK" : "Error"} />
      <InfoRow label="Version" value={health.version} />
      <InfoRow label="Uptime" value={format(health.uptime)} />
      <InfoRow
        label="Current Time"
        value={new Date(health.timestamp).toLocaleString()}
      />
      <InfoRow label="Environment" value="Browser Storage" />

      <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-800">
        Note: This demo uses localStorage. In production, use a real backend.
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex justify-between py-3 border-b">
      <span className="text-gray-600 font-medium">{label}</span>
      <span className="text-gray-800">{value}</span>
    </div>
  );
}
