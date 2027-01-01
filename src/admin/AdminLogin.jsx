import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { loginInitiate } from "../redux/actions/loginAction";

export default function AdminLogin() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { loading, error } = useSelector((state) => state.adminLogin || {});

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      return alert("Please enter both email and password");
    }
    // same like login
    dispatch(loginInitiate({ email, password }, navigate));
  };

  return (
    <>
      <style>{`
        *{ box-sizing:border-box; margin:0; padding:0; }
        html, body, #root{
          height:100%;
          width:100%;
          font-family: ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial;
          background:#0b1020;
        }

        :root{
          --bg:#0b1020;
          --border: rgba(255,255,255,.12);
          --text: rgba(255,255,255,.92);
          --muted: rgba(255,255,255,.68);
          --brand1:#6D5BFF;
          --brand2:#22D3EE;
          --danger:#ff6b6b;
        }

        body{
          background:
            radial-gradient(900px 600px at 10% 10%, rgba(109,91,255,.16), transparent 55%),
            radial-gradient(900px 600px at 90% 25%, rgba(34,211,238,.14), transparent 55%),
            linear-gradient(180deg, #070a16, var(--bg));
          color: var(--text);
        }

        .page{
          min-height:100vh;
          display:grid;
          place-items:center;
          padding: 22px 14px;
          background:
            radial-gradient(700px 500px at 15% 15%, rgba(99,102,241,.45), transparent 60%),
            radial-gradient(700px 500px at 85% 85%, rgba(37,99,235,.45), transparent 60%),
            linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #1e3a8a 100%);
        }

        .card{
          width: 100%;
          max-width: 420px;
          background: #fff;
          color: #0f172a;
          border: none;
          border-top: 5px solid #4f46e5;
          border-radius: 20px;
          padding: 28px 24px;
          box-shadow: 0 30px 70px rgba(15,23,42,.45);
        }

        .title{
          font-size: 20px;
          font-weight: 900;
          margin-bottom: 6px;
          color: #1e1b4b;
        }
        .subtitle{
          color: #64748b;
          font-size: 13px;
          margin-bottom: 14px;
        }

        .field{ margin-top: 12px; }
        .label{
          font-size: 13px;
          font-weight: 800;
          margin-bottom: 8px;
          color: #334155;
        }
        .input{
          width:100%;
          padding: 12px 12px;
          border-radius: 12px;
          border: 1.5px solid #c7d2fe;
          background: #f8fafc;
          color: #0f172a;
          font-size: 15px;
          outline:none;
        }
        .input:focus{
          border-color: #6366f1;
          background: #fff;
          box-shadow: 0 0 0 4px rgba(99,102,241,.15);
        }

        .btn{
          width: 100%;
          margin-top: 16px;
          padding: 12px 12px;
          border-radius: 12px;
          border: none;
          cursor:pointer;
          font-weight: 900;
          letter-spacing:.5px;
          background: linear-gradient(135deg, #4f46e5, #2563eb);
          color: #fff;
          font-size: 15px;
          box-shadow: 0 10px 22px rgba(79,70,229,.35);
        }
        .btn:disabled{ opacity:.65; cursor:not-allowed; }

        .error{
          margin-top: 12px;
          padding: 10px 12px;
          border-radius: 12px;
          border: 1px solid #fecaca;
          background: #fef2f2;
          color: #b91c1c;
          font-weight: 700;
          font-size: 13px;
        }
      `}</style>

      <main className="page">
        <div className="card">
          <div className="title">Admin Investment Portal Login</div>
          <div className="subtitle">Sign in to manage investor accounts, top-ups, referral trees & withdrawals.</div>

          <form onSubmit={handleSubmit}>
            <div className="field">
              <div className="label">Email</div>
              <input
                className="input"
                type="email"
                placeholder="Enter admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>

            <div className="field">
              <div className="label">Password</div>
              <input
                className="input"
                type="password"
                placeholder="Enter admin password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>

            <button className="btn" type="submit" disabled={loading}>
              {loading ? "Signing In..." : "Login"}
            </button>

            {error && <div className="error">{error}</div>}
          </form>
        </div>
      </main>
    </>
  );
}
