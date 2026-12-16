"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { getApi, postApi } from "../lib/api";
export type Brand = { site_name: string; logo: string; accent_color: string };
const fallback: Brand = {
  site_name: "Falcon Crypto Markets",
  logo: "/assets/falcon.svg",
  accent_color: "#1688da",
};
const Context = createContext<{ brand: Brand; refresh: () => Promise<void> }>({
  brand: fallback,
  refresh: async () => {},
});
export function BrandingProvider({ children }: { children: React.ReactNode }) {
  const [brand, setBrand] = useState<Brand>(fallback);
  const refresh = async () => {
    try {
      const r = await getApi<{ branding: Brand }>("branding");
      setBrand({ ...fallback, ...r.branding });
    } catch {
      /* Existing installations keep their default branding until migrated. */
    }
  };
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    document.title = brand.site_name;
    document.documentElement.style.setProperty("--blue", brand.accent_color);
  }, [brand]);
  return (
    <Context.Provider value={{ brand, refresh }}>{children}</Context.Provider>
  );
}
export function useBrand() {
  return useContext(Context);
}
export function BrandingSettings() {
  const { brand, refresh } = useBrand();
  const [name, setName] = useState(brand.site_name),
    [color, setColor] = useState(brand.accent_color),
    [logo, setLogo] = useState(brand.logo),
    [status, setStatus] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    setName(brand.site_name);
    setColor(brand.accent_color);
    setLogo(brand.logo);
  }, [brand]);
  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      await postApi("admin_branding", {
        site_name: name,
        accent_color: color,
        logo,
      });
      await refresh();
      setStatus("Branding saved. It will appear for all visitors.");
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Unable to save branding.");
    } finally {
      setBusy(false);
    }
  }
  function file(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(f.type) ||
      f.size > 250 * 1024
    ) {
      setStatus("Choose a PNG, JPEG or WebP image no larger than 250 KB.");
      e.target.value = "";
      return;
    }
    const r = new FileReader();
    r.onload = () => setLogo(String(r.result));
    r.readAsDataURL(f);
  }
  return (
    <form className="brand-form" onSubmit={save}>
      <h2>Site branding</h2>
      <p>Set the name, logo and accent colour shown across the site.</p>
      <label>
        Site name
        <input
          value={name}
          maxLength={80}
          minLength={2}
          required
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Logo <small>PNG, JPEG or WebP, up to 250 KB</small>
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={file}
        />
      </label>
      <div className="brand-preview">
        <img src={logo} alt="Logo preview" />
        <button type="button" onClick={() => setLogo("/assets/logo.svg")}>
          Use default logo
        </button>
      </div>
      <label>
        Accent colour
        <input
          type="color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
        />
      </label>
      <button className="primary-btn" disabled={busy}>
        {busy ? "Saving…" : "Save branding"}
      </button>
      <p role="status">{status}</p>
    </form>
  );
}
