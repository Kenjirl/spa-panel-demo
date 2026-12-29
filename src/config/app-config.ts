export const APP_CONFIG = {
  name: "Spa Panel",
  description: "Panel pelanggan, kunjungan dan jadwal untuk spa",
};

/** Lets staff install the panel like an app. Only for staff pages, because it opens on Beranda. */
export const INSTALLABLE = {
  manifest: "/spa-panel-demo/panel.webmanifest",
  appleWebApp: { capable: true, title: APP_CONFIG.name },
};
