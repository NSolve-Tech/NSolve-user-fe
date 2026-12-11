import React, { useState } from "react";
import Brand from "./Brand.jsx";
import PasswordInput from "./PasswordInput.jsx";
import { studentApi } from "./student-api.js";
import "./auth-pages.css";

const initialApplication = {
  schoolName: "",
  npsn: "",
  educationLevel: "",
  address: "",
  city: "",
  province: "",
  officialEmail: "",
  schoolPhone: "",
  representativeName: "",
  representativePosition: "",
  representativeEmail: "",
  representativePhone: "",
  message: "",
};

function PageFrame({ eyebrow, title, description, children }) {
  return <main className="auth-page">
    <section className="auth-card">
      <Brand variant="top" />
      <div className="auth-heading">
        <span>{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {children}
    </section>
  </main>;
}

export function SchoolApplicationPage() {
  const [values, setValues] = useState(initialApplication);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      await studentApi.submitSchoolApplication(values);
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  if (submitted) {
    return <PageFrame
      eyebrow="PENGAJUAN SEKOLAH"
      title="Pengajuan terkirim"
      description="Tim Super Admin akan meninjau data sekolah. Informasi tindak lanjut akan dikirim ke email penanggung jawab."
    >
      <p className="auth-switch"><a href="/login">Kembali ke halaman masuk</a></p>
    </PageFrame>;
  }

  return <PageFrame
    eyebrow="PENGAJUAN SEKOLAH"
    title="Daftarkan sekolah"
    description="Isi informasi resmi sekolah dan penanggung jawab untuk verifikasi oleh Super Admin."
  >
    <form onSubmit={submit}>
      <label>Nama resmi sekolah
        <input value={values.schoolName} onChange={(event) => update("schoolName", event.target.value)} required minLength="2" maxLength="160" />
      </label>
      <label>NPSN
        <input inputMode="numeric" pattern="[0-9]{8}" value={values.npsn} onChange={(event) => update("npsn", event.target.value.replace(/\D/g, "").slice(0, 8))} required />
        <small>Masukkan 8 digit NPSN sekolah.</small>
      </label>
      <label>Jenjang pendidikan
        <select value={values.educationLevel} onChange={(event) => update("educationLevel", event.target.value)} required>
          <option value="">Pilih jenjang</option>
          {["SD", "MI", "SMP", "MTs", "SMA", "MA", "SMK", "Perguruan Tinggi", "Lainnya"].map((item) => <option key={item}>{item}</option>)}
        </select>
      </label>
      <label>Alamat sekolah
        <input value={values.address} onChange={(event) => update("address", event.target.value)} required minLength="5" maxLength="500" />
      </label>
      <label>Kota/Kabupaten
        <input value={values.city} onChange={(event) => update("city", event.target.value)} required minLength="2" maxLength="120" />
      </label>
      <label>Provinsi
        <input value={values.province} onChange={(event) => update("province", event.target.value)} required minLength="2" maxLength="120" />
      </label>
      <label>Email resmi sekolah
        <input type="email" autoComplete="email" value={values.officialEmail} onChange={(event) => update("officialEmail", event.target.value)} required maxLength="254" />
      </label>
      <label>Telepon sekolah
        <input type="tel" value={values.schoolPhone} onChange={(event) => update("schoolPhone", event.target.value)} required minLength="7" maxLength="40" />
      </label>
      <label>Nama Admin Sekolah (penanggung jawab)
        <input autoComplete="name" value={values.representativeName} onChange={(event) => update("representativeName", event.target.value)} required minLength="2" maxLength="120" />
      </label>
      <label>Jabatan
        <input value={values.representativePosition} onChange={(event) => update("representativePosition", event.target.value)} required minLength="2" maxLength="120" />
      </label>
      <label>Email Admin Sekolah (penanggung jawab)
        <input type="email" value={values.representativeEmail} onChange={(event) => update("representativeEmail", event.target.value)} required maxLength="254" />
      </label>
      <label>Nomor telepon Admin Sekolah (penanggung jawab)
        <input type="tel" value={values.representativePhone} onChange={(event) => update("representativePhone", event.target.value)} required minLength="7" maxLength="40" />
      </label>
      <label>Pesan tambahan (opsional)
        <input value={values.message} onChange={(event) => update("message", event.target.value)} maxLength="1000" />
      </label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? "Mengirim..." : "Kirim Pengajuan"}</button>
    </form>
    <p className="auth-switch"><a href="/daftar">Kembali ke pendaftaran siswa</a></p>
  </PageFrame>;
}

export function SchoolAdminSetupPage() {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("Konfirmasi kata sandi tidak sama.");
      return;
    }
    setSaving(true);
    try {
      await studentApi.acceptSchoolAdminInvite({ token, password });
      setAccepted(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return <PageFrame
    eyebrow="AKTIVASI ADMIN SEKOLAH"
    title={accepted ? "Akun siap digunakan" : "Buat kata sandi"}
    description={accepted
      ? "Aktivasi selesai. Masuk menggunakan email penanggung jawab yang menerima undangan."
      : "Tautan ini hanya dapat digunakan satu kali dan berlaku selama 72 jam."}
  >
    {accepted ? <p className="auth-switch"><a href="/login">Masuk sebagai Admin Sekolah</a></p> : (
      <form onSubmit={submit}>
        <label>Kata sandi baru
          <PasswordInput autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={12} maxLength={128} />
          <small>Gunakan minimal 12 karakter.</small>
        </label>
        <label>Konfirmasi kata sandi
          <PasswordInput autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required minLength={12} maxLength={128} />
        </label>
        {error && <p className="auth-error" role="alert">{error}</p>}
        <button type="submit" disabled={saving || !token}>{saving ? "Mengaktifkan..." : "Aktifkan Akun"}</button>
      </form>
    )}
  </PageFrame>;
}
