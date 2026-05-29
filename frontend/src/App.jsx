import { useEffect, useState } from "react";
import logo from "./assets/logo.png";

function parseJwt(token) {
  try {
    return JSON.parse(atob(token.split(".")[1]));
  } catch {
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(null);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [sales, setSales] = useState([]);

  const [client, setClient] = useState("");
  const [product, setProduct] = useState("");
  const [amount, setAmount] = useState("");

  const [search, setSearch] = useState("");

  const stages = ["Discovery", "Proposal Sent", "Negotiation"];

  /* ---------------- AUTO LOGIN ---------------- */
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      const decoded = parseJwt(token);
      if (decoded) setUser(decoded);
    }
  }, []);

  /* ---------------- FETCH ---------------- */
  useEffect(() => {
    if (user) fetchSales();
  }, [user]);

  const fetchSales = async () => {
    const token = localStorage.getItem("token");

    const res = await fetch("http://localhost:5001/sales", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();
    setSales(data);
  };

  /* ---------------- LOGIN ---------------- */
  const login = async () => {
    const res = await fetch("http://localhost:5001/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message);
      return;
    }

    localStorage.setItem("token", data.token);
    setUser(data.user);
  };

  /* ---------------- LOGOUT ---------------- */
  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    setSales([]);
  };

  /* ---------------- ADD SALE ---------------- */
  const addSale = async () => {
    const token = localStorage.getItem("token");

    const res = await fetch("http://localhost:5001/add-sale", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ client, product, amount }),
    });

    const data = await res.json();

    if (res.ok) {
      setSales((prev) => [...prev, data]);
      setClient("");
      setProduct("");
      setAmount("");
    }
  };

  /* ---------------- DELETE ---------------- */
  const deleteSale = async (id) => {
    const token = localStorage.getItem("token");

    await fetch(`http://localhost:5001/delete-sale/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    setSales((prev) => prev.filter((s) => s.id !== id));
  };

  /* ---------------- STAGE ---------------- */
  const changeStage = async (id, stage) => {
    const token = localStorage.getItem("token");

    await fetch(`http://localhost:5001/change-stage/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ stage }),
    });

    setSales((prev) =>
      prev.map((s) => (s.id === id ? { ...s, stage } : s))
    );
  };

  /* ---------------- FILTER ---------------- */
  const visible =
    user?.role === "admin"
      ? sales
      : sales.filter((s) => s.seller === user?.username);

  const filtered = visible.filter((s) =>
    s.client.toLowerCase().includes(search.toLowerCase())
  );

  const totalRevenue = visible.reduce((a, b) => a + b.amount, 0);

  const stageCount = (stage) =>
    visible.filter((s) => s.stage === stage).length;

  /* ---------------- MONTHLY SELLER ANALYTICS ---------------- */
  const sellerStats = ["sales_1", "sales_2"].map((name) => {
    const data = sales.filter((s) => s.seller === name);

    return {
      name,
      deals: data.length,
      revenue: data.reduce((a, b) => a + b.amount, 0),
    };
  });

  /* ---------------- LOGIN UI ---------------- */
  if (!user) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="bg-slate-900 p-6 rounded-xl w-80">
          <img src={logo} className="w-20 mx-auto mb-4" />

          <input
            className="w-full p-2 mb-2 bg-slate-800 rounded"
            placeholder="username"
            onChange={(e) => setUsername(e.target.value)}
          />

          <input
            type="password"
            className="w-full p-2 mb-4 bg-slate-800 rounded"
            placeholder="password"
            onChange={(e) => setPassword(e.target.value)}
          />

          <button
            onClick={login}
            className="w-full bg-emerald-500 p-2 rounded"
          >
            Login
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- DASHBOARD ---------------- */
  return (
    <div className="bg-slate-950 text-white min-h-screen flex">

      {/* SIDEBAR */}
      <div className="w-64 bg-slate-900 p-5">
        <img src={logo} className="w-24 mb-4" />

        <p className="text-gray-400">Welcome</p>
        <h2 className="text-xl font-bold">{user.username}</h2>

        <button onClick={logout} className="mt-6 text-red-400">
          Logout
        </button>
      </div>

      {/* MAIN */}
      <div className="flex-1 p-6 space-y-6">

        {/* STATS */}
        <div className="grid grid-cols-4 gap-4">

          <div className="bg-slate-900 p-4 rounded-xl">
            <p>Total Revenue</p>
            <h2 className="text-emerald-400 text-xl font-bold">
              ${totalRevenue}
            </h2>
          </div>

          {stages.map((s) => (
            <div key={s} className="bg-slate-900 p-4 rounded-xl">
              <p>{s}</p>
              <h2 className="text-emerald-400 text-xl font-bold">
                {stageCount(s)}
              </h2>
            </div>
          ))}
        </div>

        {/* ADMIN DASHBOARD */}
        {user.role === "admin" && (
          <div className="bg-slate-900 p-4 rounded-xl">
            <h2 className="text-emerald-400 text-xl mb-4">
              Seller Monthly Performance
            </h2>

            <div className="grid grid-cols-2 gap-4">
              {sellerStats.map((s) => (
                <div key={s.name} className="bg-slate-800 p-4 rounded-xl">
                  <h3 className="font-bold">{s.name}</h3>
                  <p>Deals: {s.deals}</p>
                  <p className="text-emerald-400">
                    Revenue: ${s.revenue}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SEARCH */}
        <input
          className="w-1/3 p-3 bg-slate-900 rounded-xl"
          placeholder="Search client..."
          onChange={(e) => setSearch(e.target.value)}
        />

        {/* TABLE */}
        <div className="bg-slate-900 rounded-xl overflow-x-auto">

          <table className="w-full text-sm">
            <thead className="text-gray-400">
              <tr>
                <th className="p-3">Client</th>
                <th>Product</th>
                <th>Amount</th>
                <th>Stage</th>
                <th>Seller</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-t border-slate-800">

                  <td className="p-3">{s.client}</td>
                  <td>{s.product}</td>
                  <td className="text-emerald-400">${s.amount}</td>

                  <td>
                    <select
                      value={s.stage}
                      onChange={(e) =>
                        changeStage(s.id, e.target.value)
                      }
                      className="bg-slate-800 p-1 rounded"
                    >
                      {stages.map((st) => (
                        <option key={st}>{st}</option>
                      ))}
                    </select>
                  </td>

                  <td className="text-emerald-400">{s.seller}</td>

                  <td>
                    <button
                      onClick={() => deleteSale(s.id)}
                      className="text-red-400"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

          </table>
        </div>

        {/* ADD */}
        {user.role === "sales" && (
          <div className="bg-slate-900 p-4 rounded-xl">

            <div className="grid grid-cols-4 gap-3">

              <input
                className="p-2 bg-slate-800 rounded"
                placeholder="Client"
                value={client}
                onChange={(e) => setClient(e.target.value)}
              />

              <input
                className="p-2 bg-slate-800 rounded"
                placeholder="Product"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
              />

              <input
                className="p-2 bg-slate-800 rounded"
                placeholder="Amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />

              <button
                onClick={addSale}
                className="bg-emerald-500 rounded"
              >
                Add
              </button>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}