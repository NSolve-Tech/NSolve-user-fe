import React, { useEffect, useMemo, useState } from "react";
import { adminApi, setAdminSchoolId } from "./api.js";
import PasswordInput from "../PasswordInput.jsx";
import dashboardLogo from "../icon.png";
import {
  exportActivityToExcel,
  exportResultsToExcel,
  printResultsReport,
  safeFilePart,
  sortExamResults,
} from "../results-export.js";
import "./styles.css";

const navigation = [
  ["Dashboard", "/", "▦"],
  ["Sekolah", "/sekolah", "⌂"],
  ["Pengajuan Sekolah", "/pengajuan-sekolah", "✉"],
  ["Data Siswa", "/siswa", "♙"],
  ["Data Guru", "/guru", "♧"],
  ["Data Admin", "/admin", "◇"],
  ["Data Kelas", "/kelas", "⌂"],
  ["Data Mata Pelajaran", "/mapel", "▤"],
  ["Data Ujian", "/ujian", "▣"],
  ["Rekap Nilai", "/nilai", "▤"],
  ["Aktivitas Pengawasan", "/pengawasan", "🛡️"],
  ["Pengaturan", "/pengaturan", "⚙"],
  ["Profil", "/profil", "◉"],
];
const roleLabels = { student: "Siswa", teacher: "Guru", admin: "Admin Sekolah", super_admin: "Super Admin" };
const pathTitles = {
  "/": "Dashboard",
  "/sekolah": "Sekolah",
  "/pengajuan-sekolah": "Pengajuan Sekolah",
  "/siswa": "Data Siswa",
  "/guru": "Data Guru",
  "/admin": "Data Admin",
  "/kelas": "Data Kelas",
  "/mapel": "Data Mata Pelajaran",
  "/ujian": "Data Ujian",
  "/nilai": "Rekap Nilai",
  "/pengaturan": "Pengaturan",
  "/profil": "Profil Admin",
  "/pengawasan": "Aktivitas Pengawasan",
};

function initials(name = "") {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
}

function scopedPath(basePath, path) {
  if (!basePath) return path;
  return path === "/" ? basePath : `${basePath}${path}`;
}

function Alert({ error, notice }) {
  return <>
    {error && <p className="alert error" role="alert">{error}</p>}
    {notice && <p className="alert success" role="status">{notice}</p>}
  </>;
}

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onLogin({ email, password });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }
  return <main className="login-page">
    <form className="login-card" onSubmit={submit}>
      <div className="login-brand"><img src={dashboardLogo} alt="Logo NSolve-Tech" /><strong>NSolve-Tech</strong></div>
      <p>RUANG KERJA ADMIN</p>
      <h1>Masuk ke Dashboard Admin</h1>
      <label>Email<input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Kata Sandi<PasswordInput autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <p className="alert error" role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={loading}>{loading ? "Memeriksa..." : "Masuk"}</button>
    </form>
  </main>;
}

function Shell({
  user,
  path,
  onLogout,
  children,
  schools,
  selectedSchoolId,
  onSchoolChange,
  isPlatformAdmin,
  basePath,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenuOpen]);
  const activeSchool = schools.find((school) => school.id === selectedSchoolId);
  const schoolName = activeSchool?.name ?? user.schoolName ?? "Sekolah";
  return <div className="admin-app">
    {mobileMenuOpen && <button className="admin-drawer-backdrop" type="button" aria-label="Tutup menu" onClick={() => setMobileMenuOpen(false)} />}
    <aside className={`admin-sidebar ${mobileMenuOpen ? "mobile-open" : ""}`} id="admin-mobile-navigation">
      <a className="brand" href={scopedPath(basePath, "/")}>
        <img className="brand-logo" src={dashboardLogo} alt="Logo NSolve-Tech" />
        <span><strong>NSolve-Tech</strong><small>PORTAL ADMIN</small></span>
      </a>
      <div className="workspace-label">RUANG KERJA ADMIN</div>
      <nav aria-label="Navigasi admin">
        {navigation.filter(([, href]) =>
          (href !== "/sekolah" && href !== "/pengajuan-sekolah") || isPlatformAdmin,
        ).map(([label, href, icon]) => <a className={path === href ? "active" : ""} href={scopedPath(basePath, href)} key={href} onClick={() => setMobileMenuOpen(false)}>
          <i aria-hidden="true">{icon}</i><span>{label}</span>
        </a>)}
      </nav>
      <div className="sidebar-school"><span>⌂</span>{schoolName}</div>
      <button className="admin-mobile-logout" type="button" onClick={onLogout}>⇥ Keluar</button>
    </aside>
    <div className="admin-main">
      <header className="admin-header">
        <button
          className="admin-menu-button"
          type="button"
          aria-label="Buka menu navigasi"
          aria-controls="admin-mobile-navigation"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
        <div className="header-school"><span>⌂</span>{isPlatformAdmin
          ? <select
            className="school-selector"
            aria-label="Pilih sekolah yang dikelola"
            value={selectedSchoolId}
            onChange={(event) => onSchoolChange(event.target.value)}
          >
            {schools.map((school) => <option key={school.id} value={school.id}>
              {school.name}{school.isActive === false ? " (Nonaktif)" : ""}
            </option>)}
          </select>
          : schoolName}</div>
        <div className="account">
          <span><strong>{user.fullName}</strong><small>{roleLabels[user.role] ?? "Admin"}</small></span>
          <span className="admin-mobile-bell" aria-label="Notifikasi"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" /></svg></span>
          <i>{initials(user.fullName)}</i>
          <button type="button" onClick={onLogout}>⇥ <span>Keluar</span></button>
        </div>
      </header>
      <main className="content">
        <div className="page-title"><div><span>ADMINISTRASI SEKOLAH</span><h1>{pathTitles[path] ?? "Dashboard Admin"}</h1></div></div>
        {children}
      </main>
    </div>
  </div>;
}

function Dashboard({ basePath }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([
      adminApi.users("student"),
      adminApi.users("teacher"),
      adminApi.users("admin"),
      adminApi.classes(),
      adminApi.exams(),
      adminApi.activity(),
    ]).then(([students, teachers, admins, classes, exams, activity]) => {
      if (active) setData({
        students: students.users.length,
        teachers: teachers.users.length,
        admins: admins.users.length,
        classes: classes.classes.length,
        exams: exams.exams.length,
        events: activity.events.length,
      });
    }).catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, []);
  return <>
    <Alert error={error} />
    <section className="stats">
      {[
        ["Siswa", data?.students, "♙", "/siswa"],
        ["Guru", data?.teachers, "♧", "/guru"],
        ["Admin", data?.admins, "◇", "/admin"],
        ["Kelas", data?.classes, "⌂", "/kelas"],
        ["Ujian", data?.exams, "▣", "/ujian"],
        ["Aktivitas Pengawasan", data?.events, "◈", "/pengawasan"],
      ].map(([label, value, icon, href]) => <a className="stat-card" href={scopedPath(basePath, href)} key={label}>
        <i>{icon}</i><span><small>{label}{label === "Aktivitas Pengawasan"  }</small><strong>{value ?? "—"}</strong></span>
      </a>)}
    </section>
    <section className="panel dashboard-welcome">
      <span>RINGKASAN SEKOLAH</span><h2>Kelola data sekolah dari satu tempat</h2>
      <p>Data siswa, guru, kelas, mata pelajaran, dan ujian mengikuti akun serta penugasan yang tersimpan di sistem.</p>
    </section>
  </>;
}

function UserEditor({ item, role, classes, subjects, schoolName, onClose, onSave, saving }) {
  const isNew = !item;
  const initialClass = classes.find((value) => value.id === item?.classId) ?? classes[0];
  const [form, setForm] = useState({
    fullName: item?.fullName ?? "",
    email: item?.email ?? "",
    role: item?.role ?? role,
    isActive: item?.isActive ?? true,
    classId: item?.classId ?? (role === "student" ? initialClass?.id ?? "" : ""),
    gradeLevel: initialClass?.gradeLevel ?? "X",
    password: "",
    subject: item?.subject ?? "",
    classIds: (item?.teacherClasses ?? []).map((value) => value.id),
  });
  const toggleClass = (id) => setForm((current) => ({
    ...current,
    classIds: current.classIds.includes(id)
      ? current.classIds.filter((value) => value !== id)
      : [...current.classIds, id],
  }));
  async function submit(event) {
    event.preventDefault();
    await onSave({
      fullName: form.fullName,
      email: form.email,
      role: form.role,
      ...(isNew ? { password: form.password } : {}),
      ...(!isNew ? { isActive: form.isActive } : {}),
      ...(form.role === "student" ? { classId: form.classId } : {}),
      ...(form.role === "teacher" ? {
        subject: form.subject,
        classIds: form.classIds,
      } : {}),
    });
  }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="modal-card" onSubmit={submit}>
      <header><div><span>DATA AKUN</span><h2>{isNew ? "Buat Akun" : `Ubah ${roleLabels[item.role] ?? "Pengguna"}`}</h2></div><button type="button" onClick={onClose} aria-label="Tutup">×</button></header>
      <label>Nama Lengkap<input value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} required minLength="2" maxLength="120" /></label>
      <label>Email<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
      {isNew && <label>Sekolah<input value={schoolName ?? "Sekolah"} readOnly /></label>}
      <label>Role<input value={roleLabels[form.role] ?? form.role} disabled /></label>
      {isNew && <label>Kata Sandi<PasswordInput autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required maxLength="128" /></label>}
      {form.role === "student" && <>
        <label>Jenjang<select value={form.gradeLevel} onChange={(event) => setForm({ ...form, gradeLevel: event.target.value, classId: "" })} required>
          <option value="X">X</option><option value="XI">XI</option><option value="XII">XII</option>
        </select></label>
        <label>Kelas<select value={form.classId} onChange={(event) => setForm({ ...form, classId: event.target.value })} required>
          <option value="">Pilih kelas</option>{classes.filter((value) => value.gradeLevel === form.gradeLevel).map((value) => <option value={value.id} key={value.id}>{value.name}</option>)}
        </select></label>
      </>}
      {form.role === "teacher" && <>
        <label>Mata Pelajaran<select value={form.subject} onChange={(event) => setForm({ ...form, subject: event.target.value })} required>
          <option value="">Pilih mata pelajaran</option>{subjects.map((value) => <option key={value.id} value={value.name}>{value.name}</option>)}
          {!subjects.some((value) => value.name === form.subject) && form.subject && <option value={form.subject}>{form.subject}</option>}
        </select></label>
        <label>Jenjang<select value={form.gradeLevel} onChange={(event) => setForm({ ...form, gradeLevel: event.target.value })}>
          <option value="X">X</option><option value="XI">XI</option><option value="XII">XII</option>
        </select></label>
        <fieldset><legend>Kelas yang diajar ({form.classIds.length} dipilih)</legend><div className="class-checks">{classes.filter((value) => value.gradeLevel === form.gradeLevel).map((value) => <label key={value.id}>
          <input type="checkbox" checked={form.classIds.includes(value.id)} onChange={() => toggleClass(value.id)} />{value.name}
        </label>)}</div></fieldset>
      </>}
      {!isNew && <label className="check-row"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} /> Akun aktif</label>}
      <footer><button className="secondary" type="button" onClick={onClose}>Batal</button><button className="primary" type="submit" disabled={saving}>{saving ? "Menyimpan..." : isNew ? "Buat Akun" : "Simpan Perubahan"}</button></footer>
    </form>
  </div>;
}

function ResetPasswordDialog({ item, onClose, onSubmit, saving, error }) {
  const [password, setPassword] = useState("");
  if (!item) return null;
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <form className="modal-card" onSubmit={(event) => { event.preventDefault(); onSubmit(password); }}>
      <header><div><span>ATUR KATA SANDI</span><h2>Atur Ulang Kata Sandi</h2></div><button type="button" onClick={onClose} aria-label="Tutup">×</button></header>
      <label>Email<input readOnly value={item.email} /></label>
      <label>Kata Sandi<PasswordInput autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength="128" /></label>
      {error && <p className="alert error" role="alert">{error}</p>}
      <footer><button className="secondary" type="button" onClick={onClose}>Batal</button><button className="primary" type="submit" disabled={saving}>{saving ? "Menyimpan..." : "Simpan Kata Sandi"}</button></footer>
    </form>
  </div>;
}

function UserProfileDialog({ item, onClose, onResetPassword }) {
  const [resetLogs, setResetLogs] = useState([]);
  const [logsError, setLogsError] = useState("");
  const [logsLoading, setLogsLoading] = useState(true);
  const details = [
    ["Nama Lengkap", item.fullName],
    ["Email", item.email],
    ["ID Akun", item.id],
    ["Sekolah", item.schoolName ?? "—"],
    ["Role", roleLabels[item.role] ?? item.role],
    ["Kelas", item.className ?? "—"],
    ["Mata Pelajaran", item.subject ?? "—"],
    ["Kelas Mengajar", (item.teacherClasses ?? []).map((value) => value.name).join(", ") || "—"],
    ["Status Akun", item.isActive ? "Aktif" : "Nonaktif"],
    ["Tanggal Daftar", item.createdAt ? new Date(item.createdAt).toLocaleString("id-ID") : "—"],
  ];
  useEffect(() => {
    let active = true;
    adminApi.passwordResetLogs(item.id)
      .then(({ logs }) => { if (active) setResetLogs(logs); })
      .catch((requestError) => { if (active) setLogsError(requestError.message); })
      .finally(() => { if (active) setLogsLoading(false); });
    return () => { active = false; };
  }, [item.id]);
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal-card profile-dialog" role="dialog" aria-modal="true" aria-labelledby="user-profile-title">
      <header><div><span>PROFIL PENGGUNA</span><h2 id="user-profile-title">{item.fullName}</h2></div><button type="button" onClick={onClose} aria-label="Tutup">×</button></header>
      <dl className="user-profile-details">
        {details.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <div className="password-privacy-note">
        <strong>Kata sandi tidak dapat dilihat</strong>
        <p>Kata sandi disimpan dalam bentuk hash. Gunakan reset kata sandi untuk membuat sandi sementara baru.</p>
        <button className="secondary" type="button" onClick={() => onResetPassword(item)}>Atur Ulang / Ganti Kata Sandi</button>
      </div>
      <section className="password-reset-history">
        <strong>Riwayat Pengaturan Ulang Kata Sandi</strong>
        {logsError ? <p className="alert error" role="alert">{logsError}</p>
          : logsLoading ? <p>Memuat riwayat...</p>
            : resetLogs.length ? <ul>{resetLogs.map((log) => <li key={log.id}>
              <span>{log.actorName} mengatur ulang kata sandi</span>
              <time dateTime={log.resetAt}>{new Date(log.resetAt).toLocaleString("id-ID")}</time>
            </li>)}</ul>
              : <p>Belum ada riwayat reset password.</p>}
      </section>
      <footer><button className="primary" type="button" onClick={onClose}>Tutup</button></footer>
    </section>
  </div>;
}

function UserPage({ role, title, currentUser, schoolName }) {
  const [users, setUsers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [profile, setProfile] = useState(null);
  const [creating, setCreating] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = async () => {
    const [userData, classData, subjectData] = await Promise.all([
      adminApi.users(role), adminApi.classes(), adminApi.subjects(),
    ]);
    setUsers(userData.users);
    setClasses(classData.classes);
    setSubjects(subjectData.subjects);
  };
  useEffect(() => {
    let active = true;
    Promise.all([adminApi.users(role), adminApi.classes(), adminApi.subjects()])
      .then(([userData, classData, subjectData]) => {
        if (!active) return;
        setUsers(userData.users);
        setClasses(classData.classes);
        setSubjects(subjectData.subjects);
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [role]);
  async function saveUser(body) {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      if (creating) {
        await adminApi.createUser(body);
        setNotice("Akun berhasil dibuat dengan kata sandi yang Anda tetapkan.");
        setCreating(false);
      } else {
        await adminApi.updateUser(editing.id, body);
      }
      await load();
      setEditing(null);
      if (!creating) setNotice("Data pengguna berhasil diperbarui.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }
  async function deleteUser(item) {
    const consequences = item.role === "student"
      ? "Akun, sesi login, dan seluruh riwayat ujian siswa ini akan dihapus permanen."
      : item.role === "teacher"
        ? "Akun guru, soal buatannya, ujian yang dikelola, dan seluruh riwayat terkait akan dihapus permanen."
        : "Akun dan sesi login akan dihapus permanen.";
    if (!window.confirm(`Hapus akun ${item.fullName}? ${consequences}`)) return;
    setError("");
    setNotice("");
    try {
      await adminApi.deleteUser(item.id);
      setUsers((current) => current.filter((value) => value.id !== item.id));
      setNotice("Akun berhasil dihapus.");
    } catch (requestError) {
      setError(requestError.message);
    }
  }
  async function resetPassword(item) {
    setError("");
    setNotice("");
    setResetTarget(item);
  }
  async function submitPasswordReset(password) {
    if (!resetTarget) return;
    setResettingPassword(true);
    setError("");
    setNotice("");
    try {
      await adminApi.resetPassword(resetTarget.id, { password });
      setResetTarget(null);
      setNotice("Kata sandi berhasil diubah.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setResettingPassword(false);
    }
  }
  return <>
    <Alert error={error} notice={notice} />
    {role === "admin" && <p className="hint">Jenis akun ditentukan oleh halaman Data Siswa, Data Guru, atau Data Admin. Admin tidak dapat menurunkan atau menghapus role akunnya sendiri.</p>}
    <section className="panel table-panel">
      <div className="panel-heading"><div><span>DAFTAR AKUN</span><h2>{title} <small>{loading ? "…" : users.length}</small></h2></div>
        <button className="primary" type="button" onClick={() => setCreating(true)}>
          + Tambah {role === "student" ? "Siswa" : role === "teacher" ? "Guru" : "Admin"}
        </button>
      </div>
      {loading ? <p className="empty">Memuat data...</p> : <div className="table-scroll"><table>
        <thead><tr><th>Nama</th><th>Email</th>{role === "student" && <th>Kelas</th>}{role === "teacher" && <><th>Mata Pelajaran</th><th>Kelas Mengajar</th></>}<th>Status</th><th>Terdaftar</th><th>Aksi</th></tr></thead>
        <tbody>{users.map((item) => <tr key={item.id}>
          <td data-label="Nama"><strong>{item.fullName}</strong>{item.id === currentUser.id && <small className="you-label">Anda</small>}</td>
          <td data-label="Email">{item.email}</td>
          {role === "student" && <td data-label="Kelas">{item.className ?? "Belum ditetapkan"}</td>}
          {role === "teacher" && <><td data-label="Mata Pelajaran">{item.subject ?? "—"}</td><td data-label="Kelas Mengajar">{(item.teacherClasses ?? []).map((value) => value.name).join(", ") || "Belum ditugaskan"}</td></>}
          <td data-label="Status"><span className={`status ${item.isActive ? "active" : "inactive"}`}>{item.isActive ? "Aktif" : "Nonaktif"}</span></td>
          <td data-label="Terdaftar">{new Date(item.createdAt).toLocaleDateString("id-ID")}</td>
          <td data-label="Aksi"><div className="row-actions"><button className="secondary" onClick={() => setProfile(item)}>Profil</button><button className="secondary" onClick={() => setEditing(item)}>Ubah</button><button className="secondary" onClick={() => resetPassword(item)} disabled={item.id === currentUser.id}>Atur Ulang Kata Sandi</button><button className="danger" onClick={() => deleteUser(item)}>Hapus</button></div></td>
        </tr>)}
        {!users.length && <tr><td colSpan="8">Belum ada data {title.toLowerCase()}.</td></tr>}
        </tbody>
      </table></div>}
    </section>
    {(editing || creating) && <UserEditor item={editing} role={role} classes={classes} subjects={subjects} schoolName={schoolName} onClose={() => { setEditing(null); setCreating(false); }} onSave={saveUser} saving={saving} />}
    {profile && <UserProfileDialog item={profile} onClose={() => setProfile(null)} onResetPassword={(item) => { setProfile(null); resetPassword(item); }} />}
    <ResetPasswordDialog
      item={resetTarget}
      onClose={() => setResetTarget(null)}
      onSubmit={submitPasswordReset}
      saving={resettingPassword}
      error={error}
    />
  </>;
}

function ClassesPage() {
  const [classes, setClasses] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  async function load() { setClasses((await adminApi.classes()).classes); }
  useEffect(() => {
    let active = true;
    adminApi.classes().then(({ classes: values }) => { if (active) setClasses(values); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function save(event) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      await adminApi.saveClass(editing.id, {
        name: editing.name,
        gradeLevel: editing.gradeLevel,
      });
      await load(); setEditing(null); setNotice("Data kelas berhasil disimpan.");
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }
  async function remove(item) {
    if (!window.confirm(`Hapus kelas ${item.name}? Data penugasan kelas untuk siswa dan guru serta target kelas pada ujian akan dihapus. Akun siswa, guru, dan paket ujian tetap ada.`)) return;
    try {
      await adminApi.deleteClass(item.id); setClasses((current) => current.filter((value) => value.id !== item.id));
      setNotice("Kelas berhasil dihapus."); setError("");
    } catch (requestError) { setError(requestError.message); }
  }
  return <>
    <Alert error={error} notice={notice} />
    <div className="toolbar"><p>Tambahkan kelas sesuai struktur sekolah. Kelas nonaktif tidak muncul pada pendaftaran siswa.</p><button className="primary" onClick={() => setEditing({ id: null, name: "", gradeLevel: "X" })}>+ Tambah Kelas</button></div>
    <section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Kelas</th><th>Jenjang</th><th>Jumlah Siswa</th><th>Jumlah Guru</th><th>Aksi</th></tr></thead><tbody>
      {classes.map((item) => <tr key={item.id}><td data-label="Kelas"><strong>{item.name}</strong></td><td data-label="Jenjang">{item.gradeLevel}</td><td data-label="Jumlah Siswa">{item.studentCount}</td><td data-label="Jumlah Guru">{item.teacherCount}</td><td data-label="Aksi"><div className="row-actions"><span className={`status ${item.isActive ? "active" : "inactive"}`}>{item.isActive ? "Aktif" : "Nonaktif"}</span><button className="secondary" onClick={() => setEditing({ ...item })}>Ubah</button><button className="secondary" onClick={async () => {
        try {
          await adminApi.setClassActive(item.id, !item.isActive);
          await load();
          setNotice(`Kelas ${item.name} ${item.isActive ? "dinonaktifkan" : "diaktifkan"}.`);
          setError("");
        } catch (requestError) { setError(requestError.message); }
      }}>{item.isActive ? "Nonaktifkan" : "Aktifkan"}</button><button className="danger" onClick={() => remove(item)}>Hapus</button></div></td></tr>)}
      {!loading && !classes.length && <tr><td colSpan="5">Belum ada kelas.</td></tr>}
      {loading && <tr><td colSpan="5">Memuat data...</td></tr>}
    </tbody></table></div></section>
    {editing && <div className="modal-backdrop"><form className="modal-card" onSubmit={save}>
      <header><div><span>DATA SEKOLAH</span><h2>{editing.id ? "Ubah Kelas" : "Tambah Kelas"}</h2></div><button type="button" onClick={() => setEditing(null)}>×</button></header>
      <label>Jenjang<select value={editing.gradeLevel} onChange={(event) => setEditing({ ...editing, gradeLevel: event.target.value })}><option>X</option><option>XI</option><option>XII</option></select></label>
      <label>Nama Kelas<input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} required minLength="1" maxLength="60" placeholder="Contoh: XI F 1 atau XII IPA 2" /></label>
      <footer><button className="secondary" type="button" onClick={() => setEditing(null)}>Batal</button><button className="primary" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button></footer>
    </form></div>}
  </>;
}

function SchoolApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [workingId, setWorkingId] = useState("");
  async function load() {
    const { applications: values } = await adminApi.schoolApplications();
    setApplications(values);
  }
  useEffect(() => {
    let active = true;
    adminApi.schoolApplications().then(({ applications: values }) => {
      if (active) setApplications(values);
    }).catch((requestError) => {
      if (active) setError(requestError.message);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);
  async function review(item, status) {
    const rejectionReason = status === "rejected"
      ? window.prompt("Tuliskan alasan penolakan (minimal 3 karakter):")
      : "";
    if (status === "rejected" && rejectionReason === null) return;
    if (status === "rejected" && rejectionReason.trim().length < 3) {
      setError("Alasan penolakan minimal 3 karakter.");
      return;
    }
    setWorkingId(item.id); setError(""); setNotice("");
    try {
      await adminApi.reviewSchoolApplication(item.id, { status, rejectionReason });
      await load();
      setNotice(status === "rejected" ? "Pengajuan ditolak." : "Pengajuan masuk ke tahap peninjauan.");
      setSelected(null);
    } catch (requestError) { setError(requestError.message); }
    finally { setWorkingId(""); }
  }
  async function approve(item) {
    if (!window.confirm(`Setujui pengajuan ${item.schoolName}? Sekolah dan akun Admin Sekolah akan dibuat, lalu tautan aktivasi dikirim ke ${item.representativeEmail}.`)) return;
    setWorkingId(item.id); setError(""); setNotice("");
    try {
      const result = await adminApi.approveSchoolApplication(item.id);
      await load();
      setSelected(null);
      setNotice(result.notificationSent
        ? `Sekolah ${result.school.name} disetujui dan tautan aktivasi dikirim.`
        : `Sekolah ${result.school.name} disetujui, tetapi email aktivasi gagal dikirim. Periksa konfigurasi email server.`);
    } catch (requestError) { setError(requestError.message); }
    finally { setWorkingId(""); }
  }
  async function resendInvite(item) {
    setWorkingId(item.id); setError(""); setNotice("");
    try {
      const result = await adminApi.resendSchoolAdminInvite(item.id);
      setNotice(result.notificationSent
        ? `Tautan aktivasi dikirim ulang ke ${item.representativeEmail}.`
        : "Undangan diperbarui, tetapi email gagal dikirim. Periksa konfigurasi email server.");
    } catch (requestError) { setError(requestError.message); }
    finally { setWorkingId(""); }
  }
  return <>
    <Alert error={error} notice={notice} />
    <section className="panel table-panel">
      <div className="table-scroll"><table><thead><tr>
        <th>Sekolah</th><th>NPSN</th><th>Jenjang</th><th>Penanggung Jawab</th><th>Tanggal</th><th>Status</th><th>Aksi</th>
      </tr></thead><tbody>
        {applications.map((item) => <tr key={item.id}>
          <td data-label="Sekolah"><strong>{item.schoolName}</strong><small>{item.city}, {item.province}</small></td>
          <td data-label="NPSN">{item.npsn}</td><td data-label="Jenjang">{item.educationLevel}</td>
          <td data-label="Penanggung Jawab">{item.representativeName}<small>{item.representativeEmail}</small></td>
          <td data-label="Tanggal">{new Date(item.submittedAt).toLocaleDateString("id-ID")}</td>
          <td data-label="Status"><span className={`status ${item.status === "approved" ? "active" : item.status === "rejected" ? "inactive" : "pending"}`}>{{
            pending: "Menunggu", in_review: "Ditinjau", approved: "Disetujui", rejected: "Ditolak",
          }[item.status] ?? item.status}</span></td>
          <td data-label="Aksi"><div className="row-actions">
            <button className="secondary" type="button" onClick={() => setSelected(item)}>Detail</button>
            {["pending", "in_review"].includes(item.status) && <>
              {item.status === "pending" && <button className="secondary" type="button" disabled={workingId === item.id} onClick={() => review(item, "in_review")}>Tinjau</button>}
              <button className="primary" type="button" disabled={workingId === item.id} onClick={() => approve(item)}>Setujui</button>
              <button className="danger" type="button" disabled={workingId === item.id} onClick={() => review(item, "rejected")}>Tolak</button>
            </>}
            {item.status === "approved" && !item.adminInviteAccepted &&
              <button className="secondary" type="button" disabled={workingId === item.id} onClick={() => resendInvite(item)}>Kirim Ulang Undangan</button>}
          </div></td>
        </tr>)}
        {!loading && !applications.length && <tr><td colSpan="7">Belum ada pengajuan sekolah.</td></tr>}
        {loading && <tr><td colSpan="7">Memuat data pengajuan...</td></tr>}
      </tbody></table></div>
    </section>
    {selected && <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) setSelected(null);
    }}>
      <section className="modal-card">
        <header><div><span>PENGAJUAN SEKOLAH</span><h2>{selected.schoolName}</h2></div>
          <button type="button" aria-label="Tutup" onClick={() => setSelected(null)}>×</button></header>
        <dl className="user-profile-details">
          {[
            ["NPSN", selected.npsn], ["Jenjang", selected.educationLevel],
            ["Alamat", `${selected.address}, ${selected.city}, ${selected.province}`],
            ["Email Sekolah", selected.officialEmail], ["Telepon Sekolah", selected.schoolPhone],
            ["Penanggung Jawab", selected.representativeName],
            ["Jabatan", selected.representativePosition], ["Email", selected.representativeEmail],
            ["Telepon", selected.representativePhone], ["Pesan", selected.message || "—"],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
        {selected.rejectionReason && <Alert error={`Alasan penolakan: ${selected.rejectionReason}`} />}
        <footer><button className="secondary" type="button" onClick={() => setSelected(null)}>Tutup</button></footer>
      </section>
    </div>}
  </>;
}

function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  async function load() { setSubjects((await adminApi.subjects()).subjects); }
  useEffect(() => {
    let active = true;
    adminApi.subjects().then(({ subjects: values }) => { if (active) setSubjects(values); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function save(event) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      await adminApi.saveSubject(editing.id, { name: editing.name });
      await load(); setEditing(null); setNotice("Mata pelajaran berhasil disimpan.");
    } catch (requestError) { setError(requestError.message); }
  }
  async function remove(item) {
    if (!window.confirm(`Hapus mata pelajaran ${item.name}? Soal, paket ujian, dan seluruh riwayat ujian terkait akan dihapus permanen. Akun guru tetap ada dan mapelnya diubah menjadi Umum.`)) return;
    try {
      await adminApi.deleteSubject(item.id); setSubjects((current) => current.filter((value) => value.id !== item.id));
      setNotice("Mata pelajaran berhasil dihapus."); setError("");
    } catch (requestError) { setError(requestError.message); }
  }
  return <>
    <Alert error={error} notice={notice} />
    <div className="toolbar"><p>Menghapus mata pelajaran juga menghapus soal dan paket ujian terkait beserta riwayatnya. Akun guru tetap ada tanpa mapel tersebut.</p><button className="primary" onClick={() => setEditing({ id: null, name: "" })}>+ Tambah Mata Pelajaran</button></div>
    <section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Mata Pelajaran</th><th>Guru Pengampu</th><th>Aksi</th></tr></thead><tbody>
      {subjects.map((item) => <tr key={item.id}><td data-label="Mata Pelajaran"><strong>{item.name}</strong></td><td data-label="Guru Pengampu">{item.teacherCount}</td><td data-label="Aksi"><div className="row-actions"><button className="secondary" onClick={() => setEditing({ ...item })}>Ubah</button><button className="danger" onClick={() => remove(item)}>Hapus</button></div></td></tr>)}
      {!loading && !subjects.length && <tr><td colSpan="3">Belum ada mata pelajaran.</td></tr>}
      {loading && <tr><td colSpan="3">Memuat data...</td></tr>}
    </tbody></table></div></section>
    {editing && <div className="modal-backdrop"><form className="modal-card" onSubmit={save}>
      <header><div><span>DATA AKADEMIK</span><h2>{editing.id ? "Ubah Mata Pelajaran" : "Tambah Mata Pelajaran"}</h2></div><button type="button" onClick={() => setEditing(null)}>×</button></header>
      <label>Nama Mata Pelajaran<input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} required maxLength="100" /></label>
      <footer><button className="secondary" type="button" onClick={() => setEditing(null)}>Batal</button><button className="primary">Simpan</button></footer>
    </form></div>}
  </>;
}

function ExamsPage() {
  const [exams, setExams] = useState([]);
  const [editingToken, setEditingToken] = useState(null);
  const [tokenSaving, setTokenSaving] = useState(false);
  const [copiedToken, setCopiedToken] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    adminApi.exams().then(({ exams: values }) => { if (active) setExams(values); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, []);
  async function copyToken(code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedToken(code);
      setError("");
    } catch {
      setError("Token tidak dapat disalin. Salin token secara manual.");
    }
  }
  async function saveToken(event) {
    event.preventDefault();
    setTokenSaving(true); setError(""); setNotice("");
    try {
      const { exam } = await adminApi.updateExamToken(editingToken.id, editingToken.code);
      setExams((current) => current.map((item) =>
        item.id === exam.id ? { ...item, code: exam.code } : item,
      ));
      setNotice("Token ujian berhasil diperbarui.");
      setEditingToken(null);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setTokenSaving(false);
    }
  }
  return <>
    <Alert error={error} notice={notice} />
    <section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Judul Ujian</th><th>Mata Pelajaran</th><th>Guru</th><th>Kelas Tujuan</th><th>Status</th><th>Mulai</th><th>Selesai</th><th>Token</th><th>Aksi</th></tr></thead><tbody>
      {exams.map((exam) => <tr key={exam.id}><td data-label="Judul Ujian"><strong>{exam.title}</strong><small>{exam.questionCount} soal</small></td><td data-label="Mata Pelajaran">{exam.subject}</td><td data-label="Guru">{exam.teacherName ?? "—"}</td><td data-label="Kelas Tujuan">{exam.classes.join(", ") || "—"}</td><td data-label="Status"><span className="status active">{exam.status}</span></td><td data-label="Mulai">{new Date(exam.opensAt).toLocaleString("id-ID")}</td><td data-label="Selesai">{new Date(exam.closesAt).toLocaleString("id-ID")}</td>
        <td data-label="Token">{exam.publishedAt ? <div className="row-actions"><code>{exam.code}</code><button className="secondary" type="button" onClick={() => copyToken(exam.code)}>{copiedToken === exam.code ? "Tersalin" : "Salin"}</button></div> : "Belum dipublish"}</td>
        <td data-label="Aksi">{exam.publishedAt && <button className="secondary" type="button" onClick={() => setEditingToken({ id: exam.id, title: exam.title, code: exam.code })}>Ubah Token</button>}</td>
      </tr>)}
      {!exams.length && <tr><td colSpan="9">Belum ada ujian.</td></tr>}
    </tbody></table></div></section>
    {editingToken && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingToken(null); }}>
      <form className="modal-card" onSubmit={saveToken}>
        <header><div><span>KELOLA TOKEN UJIAN</span><h2>Ubah Token</h2></div><button type="button" onClick={() => setEditingToken(null)} aria-label="Tutup">×</button></header>
        <p className="hint">{editingToken.title}</p>
        <label>Token Ujian<input autoFocus value={editingToken.code} onChange={(event) => setEditingToken({ ...editingToken, code: event.target.value.toUpperCase() })} maxLength="6" pattern="[A-Z]{3}[0-9]{2}[#@!]" required /></label>
        <small>Format: 3 huruf, 2 angka, dan satu simbol (#, @, atau !).</small>
        <footer><button className="secondary" type="button" onClick={() => setEditingToken(null)}>Batal</button><button className="primary" disabled={tokenSaving}>{tokenSaving ? "Menyimpan..." : "Simpan Token"}</button></footer>
      </form>
    </div>}
  </>;
}

function SchoolsPage({ schools, selectedSchoolId, onSchoolsChange, onSchoolChange }) {
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    adminApi.schools()
      .then(({ schools: values }) => { if (active) onSchoolsChange(values); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function refresh() {
    const { schools: values } = await adminApi.schools();
    onSchoolsChange(values);
    if (!selectedSchoolId || !values.some((school) => school.id === selectedSchoolId)) {
      const next = values.find((school) => school.isActive) ?? values[0];
      onSchoolChange(next?.id ?? "");
    }
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true); setError(""); setNotice("");
    try {
      if (editing.isNew) {
        await adminApi.createSchool(editing);
        setNotice("Sekolah berhasil ditambahkan.");
      } else {
        await adminApi.updatePlatformSchool(editing.id, {
          name: editing.name,
          address: editing.address,
          email: editing.email,
          npsn: editing.npsn ?? "",
          educationLevel: editing.educationLevel ?? "",
          phone: editing.phone ?? "",
          city: editing.city ?? "",
          province: editing.province ?? "",
          isActive: editing.isActive,
        });
        setNotice("Data sekolah berhasil diperbarui.");
      }
      await refresh();
      setEditing(null);
    } catch (requestError) { setError(requestError.message); }
    finally { setSaving(false); }
  }

  async function remove(school) {
    const confirmed = window.confirm(
      `Hapus sekolah ${school.name}? Seluruh akun, kelas, mata pelajaran, soal, ujian, dan riwayat sekolah ini akan dihapus permanen.`,
    );
    if (!confirmed) return;
    setError(""); setNotice("");
    try {
      const result = await adminApi.deleteSchool(school.id);
      await refresh();
      setNotice(result.deleted ? "Sekolah dan seluruh datanya berhasil dihapus." : "");
    } catch (requestError) { setError(requestError.message); }
  }

  return <>
    <Alert error={error} notice={notice} />
    <div className="toolbar">
      <p>Kelola sekolah dan pantau jumlah guru, siswa, serta kelas. Kode sekolah tidak dapat diubah setelah dibuat.</p>
      <button className="primary" type="button" onClick={() => setEditing({
        isNew: true, id: "", name: "", address: "", email: "", npsn: "",
        educationLevel: "", phone: "", city: "", province: "", isActive: true,
      })}>+ Tambah Sekolah</button>
    </div>
    <section className="panel table-panel"><div className="table-scroll"><table>
      <thead><tr><th>Sekolah</th><th>Kode</th><th>Alamat</th><th>Email</th><th>Guru</th><th>Siswa</th><th>Kelas</th><th>Status</th><th>Aksi</th></tr></thead>
      <tbody>{schools.map((school) => <tr key={school.id}>
        <td data-label="Sekolah"><strong>{school.name}</strong></td><td data-label="Kode"><code>{school.id}</code></td>
        <td data-label="Alamat">{school.address || "—"}</td><td data-label="Email">{school.email || "—"}</td>
        <td data-label="Guru">{school.teacherCount ?? 0}</td><td data-label="Siswa">{school.studentCount ?? 0}</td><td data-label="Kelas">{school.classCount ?? 0}</td>
        <td data-label="Status"><span className={`status ${school.isActive ? "active" : "inactive"}`}>{school.isActive ? "Aktif" : "Nonaktif"}</span></td>
        <td data-label="Aksi"><div className="row-actions">
          <button className="secondary" type="button" onClick={() => onSchoolChange(school.id)}>Kelola</button>
          <button className="secondary" type="button" onClick={() => setEditing({ ...school, isNew: false })}>Ubah</button>
          <button className="danger" type="button" onClick={() => remove(school)}>Hapus</button>
        </div></td>
      </tr>)}
      {!loading && !schools.length && <tr><td colSpan="9">Belum ada sekolah. Tambahkan sekolah untuk mulai mengelola akun dan kelas.</td></tr>}
      {loading && <tr><td colSpan="9">Memuat data...</td></tr>}
    </tbody></table></div></section>
    {editing && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditing(null); }}>
      <form className="modal-card" onSubmit={save}>
        <header><div><span>DATA INDUK SEKOLAH</span><h2>{editing.isNew ? "Tambah Sekolah" : "Ubah Sekolah"}</h2></div><button type="button" onClick={() => setEditing(null)} aria-label="Tutup">×</button></header>
        <label>Kode Sekolah<input value={editing.id} onChange={(event) => setEditing({ ...editing, id: event.target.value.toLowerCase() })} required maxLength="80" pattern="[a-z0-9]+(-[a-z0-9]+)*" disabled={!editing.isNew} /></label>
        <label>Nama Sekolah<input value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} required minLength="2" maxLength="160" /></label>
        <label>Alamat<textarea value={editing.address ?? ""} onChange={(event) => setEditing({ ...editing, address: event.target.value })} maxLength="500" rows="3" /></label>
        <label>Email<input type="email" value={editing.email ?? ""} onChange={(event) => setEditing({ ...editing, email: event.target.value })} maxLength="254" /></label>
        <label>NPSN<input inputMode="numeric" pattern="[0-9]{8}" value={editing.npsn ?? ""} onChange={(event) => setEditing({ ...editing, npsn: event.target.value.replace(/\D/g, "").slice(0, 8) })} /></label>
        <label>Jenjang Pendidikan<input value={editing.educationLevel ?? ""} onChange={(event) => setEditing({ ...editing, educationLevel: event.target.value })} maxLength="80" /></label>
        <label>Telepon<input type="tel" value={editing.phone ?? ""} onChange={(event) => setEditing({ ...editing, phone: event.target.value })} maxLength="40" /></label>
        <label>Kota/Kabupaten<input value={editing.city ?? ""} onChange={(event) => setEditing({ ...editing, city: event.target.value })} maxLength="120" /></label>
        <label>Provinsi<input value={editing.province ?? ""} onChange={(event) => setEditing({ ...editing, province: event.target.value })} maxLength="120" /></label>
        {!editing.isNew && <label className="check-row"><input type="checkbox" checked={editing.isActive} onChange={(event) => setEditing({ ...editing, isActive: event.target.checked })} /> Sekolah aktif</label>}
        <footer><button className="secondary" type="button" onClick={() => setEditing(null)}>Batal</button><button className="primary" type="submit" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</button></footer>
      </form>
    </div>}
  </>;
}

function SchoolSettings({ onSchoolUpdated }) {
  const [school, setSchool] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  useEffect(() => {
    let active = true;
    adminApi.school().then(({ school: value }) => { if (active) setSchool(value); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, []);
  async function submit(event) {
    event.preventDefault(); setError(""); setNotice("");
    try {
      const { school: value } = await adminApi.updateSchool(school);
      setSchool(value); onSchoolUpdated(value); setNotice("Nama sekolah berhasil diperbarui.");
    } catch (requestError) { setError(requestError.message); }
  }
  return <section className="panel settings-panel">
    <div className="panel-heading"><div><span>SEKOLAH AKTIF</span><h2>Pengaturan Sekolah</h2></div></div>
    <Alert error={error} notice={notice} />
    {school && <form onSubmit={submit}><label>Nama Sekolah<input value={school.name} onChange={(event) => setSchool({ ...school, name: event.target.value })} required maxLength="160" /></label><small>ID Sekolah: {school.id}</small><button className="primary">Simpan Pengaturan</button></form>}
  </section>;
}

function AdminProfile({ user, onProfileUpdated }) {
  const [form, setForm] = useState({
    fullName: user.fullName,
    email: user.email,
    newPassword: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function submit(event) {
    event.preventDefault(); setError(""); setNotice("");
    const changingPassword = form.newPassword || form.confirmPassword;
    if (changingPassword && (!form.newPassword || !form.confirmPassword)) {
      setError("Isi dan konfirmasi kata sandi baru.");
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError("Konfirmasi kata sandi baru tidak sama.");
      return;
    }
    try {
      const { profile } = await adminApi.updateProfile({
        fullName: form.fullName,
        email: form.email,
        ...(changingPassword ? {
          newPassword: form.newPassword,
          confirmPassword: form.confirmPassword,
        } : {}),
      });
      setForm({
        fullName: profile.fullName,
        email: profile.email,
        newPassword: "",
        confirmPassword: "",
      });
      onProfileUpdated(profile);
      setNotice(changingPassword
        ? "Profil dan kata sandi Admin berhasil diperbarui."
        : "Profil Admin berhasil diperbarui.");
    } catch (requestError) { setError(requestError.message); }
  }
  return <section className="panel settings-panel">
    <div className="profile-layout"><span className="profile-avatar">{initials(user.fullName)}</span>
      <form onSubmit={submit}><div className="panel-heading"><div><span>PROFIL PENGGUNA</span><h2>Informasi Admin</h2></div></div>
        <Alert error={error} notice={notice} />
        <label>Nama Lengkap<input value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} required /></label>
        <label>Email<input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required /></label>
        <label>Role<input value="Admin" disabled /></label>
        <label>Kata Sandi Baru<PasswordInput autoComplete="new-password" value={form.newPassword} onChange={(event) => setForm({ ...form, newPassword: event.target.value })} maxLength="128" /></label>
        <label>Konfirmasi Kata Sandi Baru<PasswordInput autoComplete="new-password" value={form.confirmPassword} onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })} maxLength="128" /></label>
        <button className="primary">Simpan Profil</button>
      </form>
    </div>
  </section>;
}

function ResultsPage({ user, selectedSchoolId, isPlatformAdmin }) {
  const initialSchool = isPlatformAdmin ? selectedSchoolId : user.schoolId;
  const [results, setResults] = useState([]);
  const [schoolOptions, setSchoolOptions] = useState([]);
  const [classOptions, setClassOptions] = useState([]);
  const [schoolFilter, setSchoolFilter] = useState(initialSchool || "all");
  const [classFilter, setClassFilter] = useState("");
  const [sortOrder, setSortOrder] = useState("name-asc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([adminApi.results(isPlatformAdmin), adminApi.schools()])
      .then(async ([resultData, schoolData]) => {
        const classData = await Promise.all(schoolData.schools.map((school) =>
          adminApi.classes(isPlatformAdmin ? school.id : undefined)));
        if (!active) return;
        setResults(resultData.results);
        setSchoolOptions(schoolData.schools);
        setClassOptions(classData.flatMap((item, index) => item.classes.map((classItem) => ({
          ...classItem,
          schoolId: schoolData.schools[index].id,
          schoolName: schoolData.schools[index].name,
        }))));
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [isPlatformAdmin]);

  const schoolResults = useMemo(() => results.filter((result) =>
    schoolFilter === "all" || result.schoolId === schoolFilter), [results, schoolFilter]);
  const classes = useMemo(() => {
    return classOptions
      .filter((classItem) => schoolFilter === "all" || classItem.schoolId === schoolFilter)
      .map((classItem) => ({
        ...classItem,
        value: `${classItem.schoolId}:${classItem.id}`,
        name: classItem.name,
      }))
      .sort((first, second) =>
        first.name.localeCompare(second.name, "id", { sensitivity: "base" }) ||
        first.schoolName.localeCompare(second.schoolName, "id", { sensitivity: "base" }));
  }, [classOptions, schoolFilter]);
  const visibleResults = useMemo(() => sortExamResults(
    schoolResults.filter((result) =>
      !classFilter || `${result.schoolId}:${result.classId}` === classFilter),
    sortOrder,
  ), [schoolResults, classFilter, sortOrder]);

  async function exportExcel() {
    setExportError("");
    try {
      const subjects = [...new Set(visibleResults.map((result) => result.subject))];
      const subject = subjects.length === 1 ? subjects[0] : "Semua-Mapel";
      const schoolName = schoolFilter === "all"
        ? "Semua-Sekolah"
        : schoolOptions.find((school) => school.id === schoolFilter)?.name ?? "Sekolah";
      const className = classes.find((item) => item.value === classFilter)?.name ?? "Semua-Kelas";
      await exportResultsToExcel(
        visibleResults,
        `Nilai_${safeFilePart(subject)}_${safeFilePart(schoolName)}_${safeFilePart(className)}.xlsx`,
        { includeSchool: schoolFilter === "all" },
      );
    } catch (exportRequestError) {
      setExportError(exportRequestError.message);
    }
  }

  function exportPdf() {
    setExportError("");
    try {
      const schoolName = schoolFilter === "all"
        ? "Semua Sekolah"
        : schoolOptions.find((school) => school.id === schoolFilter)?.name ?? "Sekolah";
      const className = classes.find((item) => item.value === classFilter)?.name ?? "Semua Kelas";
      printResultsReport({
        title: "Rekap Nilai Ujian",
        subtitle: `Sekolah: ${schoolName} · Kelas: ${className} · ${visibleResults.length} hasil`,
        results: visibleResults,
        includeSchool: schoolFilter === "all",
      });
    } catch (exportRequestError) {
      setExportError(exportRequestError.message);
    }
  }

  return <section className="panel results-export-panel">
    <div className="toolbar results-toolbar">
      <div className="results-filters">
        {isPlatformAdmin && <label>Sekolah<select value={schoolFilter} onChange={(event) => {
          setSchoolFilter(event.target.value);
          setClassFilter("");
        }}>
          <option value="all">Semua Sekolah</option>
          {schoolOptions.map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
        </select></label>}
        <label>Kelas<select value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>
          <option value="">Semua Kelas</option>
          {classes.map((classItem) => <option key={classItem.value} value={classItem.value}>
            {classItem.name}{schoolFilter === "all" ? ` · ${classItem.schoolName}` : ""}
          </option>)}
        </select></label>
        <label>Urutkan<select value={sortOrder} onChange={(event) => setSortOrder(event.target.value)}>
          <option value="name-asc">Nama A-Z</option>
          <option value="name-desc">Nama Z-A</option>
          <option value="score-desc">Nilai Tertinggi</option>
          <option value="score-asc">Nilai Terendah</option>
          <option value="submitted-asc">Selesai Paling Cepat</option>
          <option value="submitted-desc">Selesai Paling Akhir</option>
        </select></label>
      </div>
      <div className="results-export-actions">
        <button className="primary" type="button" onClick={exportExcel} disabled={!visibleResults.length}>📊 Export Excel</button>
        <button className="secondary" type="button" onClick={exportPdf} disabled={!visibleResults.length}>📄 Export PDF</button>
      </div>
    </div>
    <Alert error={error || exportError} />
    {loading ? <p className="empty">Memuat hasil ujian...</p> : <div className="table-scroll">
      <table><thead><tr>
        <th>Nama Siswa</th>{schoolFilter === "all" && <th>Sekolah</th>}
        <th>Kelas</th><th>Mata Pelajaran</th><th>Judul Ujian</th><th>Nilai</th>
        <th>KKM</th><th>Status</th><th>Benar</th><th>Salah</th><th>Kosong</th><th>Waktu Submit</th>
      </tr></thead><tbody>
        {visibleResults.map((result) => <tr key={result.resultId}>
          <td data-label="Nama Siswa">{result.fullName}</td>
          {schoolFilter === "all" && <td data-label="Sekolah">{result.schoolName}</td>}
          <td data-label="Kelas">{result.className}</td>
          <td data-label="Mata Pelajaran">{result.subject}</td>
          <td data-label="Judul Ujian">{result.examTitle}</td>
          <td data-label="Nilai">{result.score}</td><td data-label="KKM">{result.kkm}</td>
          <td data-label="Status">{result.score >= result.kkm ? "Lulus" : "Remedial"}</td>
          <td data-label="Benar">{result.correctCount}</td><td data-label="Salah">{result.wrongCount}</td>
          <td data-label="Kosong">{result.unansweredCount}</td>
          <td data-label="Waktu Submit">{result.submittedAt ? new Date(result.submittedAt).toLocaleString("id-ID") : "—"}</td>
        </tr>)}
        {!visibleResults.length && !loading && <tr><td colSpan={schoolFilter === "all" ? 12 : 11}>Belum ada hasil ujian.</td></tr>}
      </tbody></table>
    </div>}
  </section>;
}

function ActivityPage() {
  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);
  const [events, setEvents] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [selectedExam, setSelectedExam] = useState(null);
  const [classFilter, setClassFilter] = useState("");
  const [expandedStudents, setExpandedStudents] = useState({});
  const [hasMore, setHasMore] = useState(false);
  const [nextOffset, setNextOffset] = useState(0);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [exportError, setExportError] = useState("");
  const eventLabels = {
    tab_hidden: "Beralih tab",
    window_blur: "Jendela kehilangan fokus",
    app_closed: "Halaman ujian ditutup",
    page_refresh: "Halaman ujian dimuat ulang",
    back_navigation: "Keluar dari halaman ujian",
  };

  useEffect(() => {
    let active = true;
    let timer;
    async function loadOverview() {
      try {
        const [examData, classData, activityData] = await Promise.all([
          adminApi.exams(),
          adminApi.classes(),
          adminApi.activity({ overviewOnly: true }),
        ]);
        if (active) {
          setExams(examData.exams);
          setClasses(classData.classes);
          setSessions(activityData.sessions ?? []);
          setError("");
        }
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
      if (active) timer = window.setTimeout(refreshSessions, 15_000);
    }
    async function refreshSessions() {
      try {
        const { sessions: activeSessions = [] } = await adminApi.activity({ overviewOnly: true });
        if (active) setSessions(activeSessions);
      } catch (requestError) {
        if (active) setError(requestError.message);
      }
      if (active) timer = window.setTimeout(refreshSessions, 15_000);
    }
    loadOverview();
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (!selectedExam) return undefined;
    let active = true;
    setEvents([]);
    setHasMore(false);
    setNextOffset(0);
    setError("");
    setExpandedStudents({});
    setClassFilter("");
    setLoading(true);
    adminApi.activity({ examId: selectedExam.id, limit: 1000 })
      .then(({ events: values, hasMore: more }) => {
        if (active) {
          setEvents(values);
          setHasMore(more);
          setNextOffset(values.length);
        }
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedExam]);

  const visibleEvents = useMemo(() => events.filter((event) =>
    !classFilter || event.className === classFilter), [events, classFilter]);
  const students = useMemo(() => {
    const groups = new Map();
    for (const event of visibleEvents) {
      const key = event.studentId;
      const group = groups.get(key) ?? [];
      group.push(event);
      groups.set(key, group);
    }
    return [...groups.entries()].map(([studentId, studentEvents]) => ({
      studentId,
      events: studentEvents.sort((first, second) =>
        Date.parse(second.occurredAt) - Date.parse(first.occurredAt)),
    })).sort((first, second) =>
      first.events[0].studentName.localeCompare(second.events[0].studentName, "id", { sensitivity: "base" }));
  }, [visibleEvents]);

  async function loadMore() {
    if (!selectedExam || loadingMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const { events: nextEvents, hasMore: more } = await adminApi.activity({
        examId: selectedExam.id,
        offset: nextOffset,
        limit: 1000,
      });
      setEvents((current) => [...current, ...nextEvents]);
      setHasMore(more);
      setNextOffset(nextOffset + nextEvents.length);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoadingMore(false);
    }
  }

  async function exportExcel() {
    setExportError("");
    try {
      await exportActivityToExcel(
        visibleEvents.map((event) => ({
          ...event,
          activityLabel: eventLabels[event.eventType] ?? event.eventType,
        })),
        `Aktivitas_Pengawasan_${safeFilePart(classFilter || "Semua-Peserta")}.xlsx`,
      );
    } catch (exportRequestError) {
      setExportError(exportRequestError.message);
    }
  }

  async function deleteEvent(event) {
    if (!window.confirm(
      `Hapus aktivitas ${eventLabels[event.eventType] ?? event.eventType} milik ${event.studentName}? Log akan dihapus, tetapi status ujian tidak diubah.`,
    )) return;
    try {
      await adminApi.deleteActivity(event.id);
      setEvents((current) => current.filter((item) => item.id !== event.id));
      setNextOffset((current) => Math.max(0, current - 1));
      setNotice("Aktivitas berhasil dihapus.");
      setError("");
    } catch (requestError) { setError(requestError.message); }
  }

  async function deleteStudentActivities(studentId, studentName) {
    if (!window.confirm(
      `Hapus seluruh aktivitas ${studentName} untuk ujian ini? Status ujian tidak diubah.`,
    )) return;
    try {
      await adminApi.deleteExamActivity(selectedExam.id, studentId);
      const deletedCount = events.filter((event) => event.studentId === studentId).length;
      setEvents((current) => current.filter((event) => event.studentId !== studentId));
      setNextOffset((current) => Math.max(0, current - deletedCount));
      setNotice(`Aktivitas ${studentName} berhasil dihapus.`);
      setError("");
    } catch (requestError) { setError(requestError.message); }
  }

  async function deleteExamActivities() {
    if (!window.confirm(
      `Hapus seluruh aktivitas ujian "${selectedExam.title}"? Status dan hasil ujian tidak diubah.`,
    )) return;
    try {
      await adminApi.deleteExamActivity(selectedExam.id);
      setEvents([]);
      setHasMore(false);
      setNextOffset(0);
      setNotice("Seluruh aktivitas ujian berhasil dihapus.");
      setError("");
    } catch (requestError) { setError(requestError.message); }
  }

  if (!selectedExam) {
    return <section className="panel activity-exams-panel">
      <div className="panel-heading"><div><span>PEMANTAUAN AKTIVITAS</span><h2>Pilih Ujian</h2></div></div>
      <Alert error={error} />
      {loading ? <p className="empty">Memuat daftar ujian...</p> : exams.length ? (
        <div className="activity-exam-grid">
          {exams.map((exam) => <button
            className="activity-exam-card"
            key={exam.id}
            type="button"
            onClick={() => { setSelectedExam(exam); setNotice(""); setExportError(""); }}
          >
            <span className="activity-exam-icon">▣</span>
            <strong>{exam.title}</strong>
            <span>{exam.subject} · {exam.classes.join(", ") || "Belum ada kelas"}</span>
            <small>{exam.teacherName || "Guru belum ditentukan"} · {exam.questionCount} soal</small>
          </button>)}
        </div>
      ) : <p className="empty">Belum ada ujian di sekolah ini.</p>}
    </section>;
  }

  const examSessions = sessions.filter((session) => session.examId === selectedExam.id);
  return <>
    <section className="panel activity-detail-header">
      <button className="secondary" type="button" onClick={() => { setSelectedExam(null); setNotice(""); }}>
        ← Daftar Ujian
      </button>
      <div><span>DETAIL AKTIVITAS UJIAN</span><h2>{selectedExam.title}</h2><p>{selectedExam.subject} · {selectedExam.classes.join(", ") || "Semua kelas"}</p></div>
      <button className="secondary activity-delete-exam" type="button" onClick={deleteExamActivities}>
        Hapus Aktivitas Ujian
      </button>
    </section>
    <section className="panel table-panel">
      <div className="panel-heading"><div><span>SESI AKTIF</span><h2>Sesi Ujian Berlangsung</h2></div></div>
      <div className="table-scroll"><table><thead><tr><th>Siswa</th><th>Kelas</th><th>Mulai</th><th>Status Sesi</th><th>Soal Terakhir</th><th>Pelanggaran</th></tr></thead><tbody>
        {examSessions.map((session) => {
          const frozen = session.lockedUntil && Date.parse(session.lockedUntil) > Date.now();
          const status = session.disqualifiedAt ? "Perlu verifikasi"
            : frozen ? "Dibekukan sementara"
              : session.lastEventType === "app_closed" ? "Halaman ujian ditutup"
                : "Sedang mengerjakan";
          return <tr key={session.attemptId}>
            <td>{session.studentName}</td><td>{session.className ?? "—"}</td>
            <td>{new Date(session.startedAt).toLocaleString("id-ID")}</td>
            <td>{status}{session.lastEventType ? ` · ${eventLabels[session.lastEventType] ?? session.lastEventType}` : ""}</td>
            <td>{session.lastQuestionNumber ? `Soal ${session.lastQuestionNumber}` : "—"}</td>
            <td>{session.violationCount}</td>
          </tr>;
        })}
        {!examSessions.length && <tr><td colSpan="6">Tidak ada sesi ujian yang sedang berlangsung.</td></tr>}
      </tbody></table></div>
    </section>
    <section className="panel activity-students-panel">
      <div className="panel-heading">
        <div><span>{visibleEvents.length} AKTIVITAS · {students.length} SISWA</span><h2>Aktivitas Peserta</h2></div>
        <div className="activity-controls">
          <label>Kelas<select value={classFilter} onChange={(event) => setClassFilter(event.target.value)}>
            <option value="">Semua Kelas</option>
            {classes.filter((classItem) => selectedExam.classes.includes(classItem.name))
              .map((classItem) => <option key={classItem.id} value={classItem.name}>{classItem.name}</option>)}
          </select></label>
          <button className="primary" type="button" onClick={exportExcel} disabled={!visibleEvents.length}>📊 Export Excel</button>
        </div>
      </div>
      <Alert error={error || exportError} notice={notice} />
      {loading ? <p className="empty">Memuat aktivitas ujian...</p> : students.length ? (
        <div className="activity-student-list">
          {students.map(({ studentId, events: studentEvents }) => {
            const latest = studentEvents[0];
            const activityNames = [...new Set(studentEvents.map((event) =>
              eventLabels[event.eventType] ?? event.eventType))];
            const expanded = Boolean(expandedStudents[studentId]);
            return <article className="activity-student-card" key={studentId}>
              <div className="activity-student-summary">
                <button type="button" onClick={() => setExpandedStudents((current) => ({
                  ...current,
                  [studentId]: !current[studentId],
                }))}>
                  <strong>{latest.studentName}</strong>
                  <span>{latest.className ?? "Kelas tidak diketahui"}</span>
                  <span><b>Jumlah Pelanggaran:</b> {studentEvents.length}</span>
                  <span><b>Aktivitas:</b> {activityNames.join(" · ")}</span>
                  <span><b>Waktu Terakhir:</b> {new Date(latest.occurredAt).toLocaleTimeString("id-ID", { hour12: false })}</span>
                  <span><b>Status:</b> {studentEvents.some((event) => event.autoSubmitted) ? "Ujian dikumpulkan otomatis" : "Aktivitas tercatat"}</span>
                </button>
                <div className="activity-student-actions">
                  <span>{expanded ? "Tutup detail" : "Lihat detail"}</span>
                  <button className="secondary" type="button" onClick={() => deleteStudentActivities(studentId, latest.studentName)}>
                    Hapus Aktivitas Siswa
                  </button>
                </div>
              </div>
              {expanded && <ol className="activity-event-list">
                {[...studentEvents].reverse().map((event) => <li key={event.id}>
                  <div>
                    <strong>Pelanggaran {event.violationNumber}</strong>
                    <span>{new Date(event.occurredAt).toLocaleTimeString("id-ID", { hour12: false })}</span>
                    <span>{eventLabels[event.eventType] ?? event.eventType}</span>
                    <span>{event.questionNumber ? `Soal aktif: ${event.questionNumber}` : "Soal aktif tidak tersedia"}</span>
                    {event.questionPrompt && <span>Soal: {event.questionPrompt}</span>}
                    {event.autoSubmitted && <b>Ujian dikumpulkan otomatis</b>}
                  </div>
                  <button className="secondary" type="button" onClick={() => deleteEvent(event)}>Hapus Aktivitas</button>
                </li>)}
              </ol>}
            </article>;
          })}
        </div>
      ) : <p className="empty">Belum ada aktivitas untuk kelas ini.</p>}
      {hasMore && !loading && <button className="secondary activity-load-more" type="button" onClick={loadMore} disabled={loadingMore}>
        {loadingMore ? "Memuat..." : "Muat 1.000 Aktivitas Berikutnya"}
      </button>}
    </section>
  </>;
}

export default function App({ basePath = "", initialUser = null, onLogout: onGlobalLogout } = {}) {
  const [auth, setAuth] = useState(() => ({
    loading: !initialUser,
    user: initialUser,
  }));
  const [authError, setAuthError] = useState("");
  const [schools, setSchools] = useState([]);
  const [selectedSchoolId, setSelectedSchoolId] = useState("");
  const [scopeLoading, setScopeLoading] = useState(false);
  const [scopeError, setScopeError] = useState("");
  const browserPath = window.location.pathname;
  const path = basePath && browserPath.startsWith(`${basePath}/`)
    ? browserPath.slice(basePath.length)
    : basePath && browserPath === basePath ? "/" : browserPath;
  useEffect(() => {
    if (initialUser) {
      setAuth({ loading: false, user: initialUser });
      return undefined;
    }
    let active = true;
    adminApi.session()
      .then(({ user }) => { if (active) setAuth({ loading: false, user: ["admin", "super_admin"].includes(user?.role) ? user : null }); })
      .catch((error) => { if (active) { setAuth({ loading: false, user: null }); if (error.message !== "Silakan masuk untuk melanjutkan." && error.message !== "Sesi masuk tidak valid atau telah berakhir.") setAuthError(error.message); } });
    return () => { active = false; };
  }, [initialUser]);
  useEffect(() => {
    if (!auth.user) {
      setAdminSchoolId("");
      setSchools([]);
      setSelectedSchoolId("");
      setScopeError("");
      return undefined;
    }
    if (auth.user.schoolId) {
      setAdminSchoolId(auth.user.schoolId);
      setSchools([{ id: auth.user.schoolId, name: auth.user.schoolName ?? "Sekolah" }]);
      setSelectedSchoolId(auth.user.schoolId);
      setScopeError("");
      return undefined;
    }
    let active = true;
    setScopeLoading(true);
    setScopeError("");
    adminApi.schools()
      .then(({ schools: values }) => {
        if (!active) return;
        const preferredId = localStorage.getItem("nsolve-admin-school");
        const selected = values.find((school) => school.id === preferredId) ?? values[0];
        setSchools(values);
        if (!selected) {
          setScopeError("Belum ada sekolah yang dapat dikelola.");
          return;
        }
        setAdminSchoolId(selected.id);
        setSelectedSchoolId(selected.id);
        localStorage.setItem("nsolve-admin-school", selected.id);
      })
      .catch((requestError) => { if (active) setScopeError(requestError.message); })
      .finally(() => { if (active) setScopeLoading(false); });
    return () => { active = false; };
  }, [auth.user]);
  async function login(credentials) {
    const { user } = await adminApi.login(credentials);
    if (!["admin", "super_admin"].includes(user.role)) throw new Error("Akun ini tidak memiliki akses Admin.");
    setAuth({ loading: false, user });
    window.history.replaceState(null, "", scopedPath(basePath, "/"));
  }
  async function logout() {
    if (onGlobalLogout) {
      await onGlobalLogout();
      return;
    }
    await adminApi.logout();
    setAuth({ loading: false, user: null });
  }
  function changeSchool(schoolId) {
    setAdminSchoolId(schoolId);
    setSelectedSchoolId(schoolId);
    if (schoolId) localStorage.setItem("nsolve-admin-school", schoolId);
    else localStorage.removeItem("nsolve-admin-school");
  }
  if (auth.loading) return <main className="loading">Memeriksa sesi...</main>;
  if (!auth.user) return <><Login onLogin={login} /><Alert error={authError} /></>;
  if (!auth.user.schoolId && scopeLoading) {
    return <main className="loading">{scopeError || "Memuat daftar sekolah..."}</main>;
  }

  const activeSchool = schools.find((school) => school.id === selectedSchoolId);
  const isPlatformAdmin = auth.user.role === "super_admin";
  const currentPath = isPlatformAdmin && !selectedSchoolId
    ? "/sekolah"
    : pathTitles[path] ? path : "/";
  let page;
  if (isPlatformAdmin && !selectedSchoolId) page = <SchoolsPage
    schools={schools}
    selectedSchoolId={selectedSchoolId}
    onSchoolsChange={setSchools}
    onSchoolChange={changeSchool}
  />;
  else if (path === "/sekolah" && isPlatformAdmin) page = <SchoolsPage
    schools={schools}
    selectedSchoolId={selectedSchoolId}
    onSchoolsChange={setSchools}
    onSchoolChange={changeSchool}
  />;
  else if (path === "/siswa") page = <UserPage role="student" title="Data Siswa" currentUser={auth.user} schoolName={activeSchool?.name ?? auth.user.schoolName} />;
  else if (path === "/guru") page = <UserPage role="teacher" title="Data Guru" currentUser={auth.user} schoolName={activeSchool?.name ?? auth.user.schoolName} />;
  else if (path === "/admin") page = <UserPage role="admin" title="Data Admin" currentUser={auth.user} schoolName={activeSchool?.name ?? auth.user.schoolName} />;
  else if (path === "/pengajuan-sekolah" && isPlatformAdmin) page = <SchoolApplicationsPage />;
  else if (path === "/kelas") page = <ClassesPage />;
  else if (path === "/mapel") page = <SubjectsPage />;
  else if (path === "/ujian") page = <ExamsPage />;
  else if (path === "/nilai") page = <ResultsPage
    user={auth.user}
    selectedSchoolId={selectedSchoolId}
    isPlatformAdmin={isPlatformAdmin}
  />;
  else if (path === "/pengaturan") page = <SchoolSettings onSchoolUpdated={(school) => setSchools((current) =>
    current.map((item) => item.id === school.id ? school : item),
  )} />;
  else if (path === "/profil") page = <AdminProfile user={auth.user} onProfileUpdated={(profile) => setAuth((current) => ({ ...current, user: { ...current.user, ...profile } }))} />;
  else if (path === "/pengawasan") page = <ActivityPage />;
  else page = <Dashboard basePath={basePath} />;
  return <Shell
    user={auth.user}
    path={currentPath}
    onLogout={logout}
    schools={schools}
    selectedSchoolId={selectedSchoolId}
    onSchoolChange={changeSchool}
    isPlatformAdmin={isPlatformAdmin}
    basePath={basePath}
  ><div key={selectedSchoolId}>{page}</div></Shell>;
}
