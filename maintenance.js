const MAINTENANCE_MODE = false;
const MAINTENANCE_MESSAGE =
  "Naka-pause muna ang live serial telemetry ng Lutron DO-5510 dahil sira ang MAX3232 (HW-044) module. Hinihintay na ang pamalit.";

function applyMaintenanceState() {
  const banner = document.getElementById("maintenanceBanner");
  const text = document.getElementById("maintenanceText");
  const badge = document.getElementById("connBadge");
  const fresh = document.getElementById("freshVal");

  if (MAINTENANCE_MODE) {
    if (banner) banner.style.display = "block";
    if (text) text.textContent = MAINTENANCE_MESSAGE;
    if (badge) {
      badge.textContent = "Under Maintenance";
      badge.className = "badge maint";
    }
    if (fresh) fresh.textContent = "Maintenance";
  } else {
    if (banner) banner.style.display = "none";
    if (badge && badge.textContent === "Under Maintenance") {
      badge.textContent = "Connecting...";
      badge.className = "badge";
    }
    if (fresh && fresh.textContent === "Maintenance") {
      fresh.textContent = "Waiting...";
    }
  }
}
