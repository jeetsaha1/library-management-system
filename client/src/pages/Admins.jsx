import { useEffect, useState } from "react";
import api from "../services/api";
import Loading from "../components/common/Loading";

const emptyForm = { name: "", email: "", password: "" };

export default function Admins() {
  const [admins, setAdmins] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadAdmins() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("/users/admins");
      setAdmins(response.data.admins || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load administrator accounts."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdmins();
  }, []);

  function handleChange(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setSubmitting(true);

    try {
      const response = await api.post("/users/admins", form);
      setMessage(response.data.message || "Administrator account created.");
      setForm(emptyForm);
      await loadAdmins();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create the administrator account."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="container py-4">
      <header className="mb-4">
        <p className="eyebrow mb-1">System access</p>
        <h1 className="h2 fw-bold">Administrator Management</h1>
        <p className="text-secondary mb-0">
          Create and review accounts with full administrative access.
        </p>
      </header>

      {message && (
        <div className="alert alert-success" role="status">
          {message}
        </div>
      )}
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}

      <section className="card mb-4">
        <div className="card-body p-4">
          <h2 className="h5 fw-bold mb-3">Create administrator</h2>
          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label" htmlFor="admin-name">
                  Full name
                </label>
                <input
                  id="admin-name"
                  className="form-control"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  maxLength={100}
                  autoComplete="name"
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label" htmlFor="admin-email">
                  Email address
                </label>
                <input
                  id="admin-email"
                  className="form-control"
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  maxLength={254}
                  autoComplete="email"
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label" htmlFor="admin-password">
                  Temporary password
                </label>
                <input
                  id="admin-password"
                  className="form-control"
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  minLength={12}
                  autoComplete="new-password"
                  required
                />
                <div className="form-text">
                  Use at least 12 characters.
                </div>
              </div>
            </div>
            <button
              className="btn btn-primary mt-3"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Creating..." : "Create administrator"}
            </button>
          </form>
        </div>
      </section>

      <section className="card">
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 fw-bold mb-0">Existing administrators</h2>
            <button
              type="button"
              className="btn btn-outline-secondary btn-sm"
              onClick={loadAdmins}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <Loading message="Loading administrators..." />
          ) : admins.length === 0 ? (
            <p className="text-secondary mb-0">
              No administrator accounts found.
            </p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {admins.map((admin) => (
                    <tr key={admin.id}>
                      <td>{admin.name}</td>
                      <td>{admin.email}</td>
                      <td>
                        <span className="badge text-bg-primary">
                          Administrator
                        </span>
                      </td>
                      <td>
                        {admin.createdAt
                          ? new Date(admin.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
