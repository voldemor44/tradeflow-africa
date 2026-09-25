import React, { useEffect } from "react";
import { NavLink, useNavigate } from "react-router";
import Sidebar from "./Sidebar";
import axiosClient from "../axios-client";
import { useStateContext } from "../contexts/ContextProvider";
import { useTranslation } from "react-i18next";

// ============================================================
// SOUS-COMPOSANTS
// ============================================================

// Notification individuelle
const NotificationItem = ({
  avatar,
  initials,
  name,
  message,
  emoji,
  time,
  date,
  isRead,
}) => {
  const { t } = useTranslation();
  return (
  <div
    className={`px-2 px-sm-3 py-3 notification-card position-relative ${isRead ? "read" : "unread"} border-bottom`}
  >
    <div className="d-flex align-items-center justify-content-between position-relative">
      <div className="d-flex">
        <div className="avatar avatar-m status-online me-3">
          {avatar ? (
            <img className="rounded-circle" src={avatar} alt={name} />
          ) : (
            <div className="avatar-name rounded-circle">
              <span>{initials}</span>
            </div>
          )}
        </div>
        <div className="flex-1 me-sm-3">
          <h4 className="fs-9 text-body-emphasis">{name}</h4>
          <p className="fs-9 text-body-highlight mb-2 mb-sm-3 fw-normal">
            {emoji && <span className="me-1 fs-10">{emoji}</span>}
            {message}
            <span className="ms-2 text-body-quaternary text-opacity-75 fw-bold fs-10">
              {time}
            </span>
          </p>
          <p className="text-body-secondary fs-9 mb-0">
            <span className="me-1 fas fa-clock" />
            <span className="fw-bold">{date}</span>
          </p>
        </div>
      </div>
      <div className="dropdown notification-dropdown">
        <button
          className="btn fs-10 btn-sm dropdown-toggle dropdown-caret-none transition-none"
          type="button"
          data-bs-toggle="dropdown"
          data-boundary="window"
          aria-haspopup="true"
          aria-expanded="false"
          data-bs-reference="parent"
        >
          <span className="fas fa-ellipsis-h fs-10 text-body" />
        </button>
        <div className="dropdown-menu py-2">
          <a className="dropdown-item" href="#!">
            {isRead ? t("notifications.markUnread") : t("notifications.markRead")}
          </a>
        </div>
      </div>
    </div>
  </div>
  );
};

// Dropdown notifications — alimenté par les données réelles de l'API
// (GET /notifications/, chargé par DashboardLayout).
const NotificationsDropdown = ({ alerts = {}, onRefresh }) => {
  const { t } = useTranslation();
  const unreadCount = alerts.notifications || 0;

  // Emoji par type de notification (cf. Notification.NotificationType)
  const NOTIF_EMOJI = {
    status_change: "🚢",
    document_expiry: "⚠️",
    document_expired: "🔴",
    vessel_arrived: "⚓",
    payment_due: "💳",
    payment_overdue: "🔴",
    customs_alert: "📋",
    system: "🔔",
  };

  // Ancienneté compacte : « à l'instant », « 10m », « 2h », « 3j »
  const relTime = (iso) => {
    if (!iso) return "";
    const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
    if (minutes < 1) return t("notifications.justNow");
    if (minutes < 60) return `${minutes}m`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours}h`;
    return `${Math.round(hours / 24)}j`;
  };

  const notifications = (alerts.items ?? []).map((n) => ({
    id: n.id,
    name: n.title,
    message: n.shipment_ref
      ? `${n.type_display} · ${n.shipment_ref}`
      : n.type_display,
    emoji: NOTIF_EMOJI[n.type] ?? "🔔",
    time: relTime(n.created_at),
    date: n.created_at ? new Date(n.created_at).toLocaleString() : "",
    isRead: n.is_read,
    initials: "TF",
  }));

  const handleMarkAllRead = () => {
    axiosClient
      .post("/notifications/mark-all-read/", {})
      .then(() => onRefresh?.())
      .catch(() => {});
  };

  return (
    <li className="nav-item dropdown">
      <a
        className="nav-link position-relative"
        href="#"
        style={{ minWidth: "2.25rem" }}
        role="button"
        data-bs-toggle="dropdown"
        aria-haspopup="true"
        aria-expanded="false"
        data-bs-auto-close="outside"
      >
        <span className="d-block" style={{ height: 20, width: 20 }}>
          <span data-feather="bell" style={{ height: 20, width: 20 }} />
        </span>
        {unreadCount > 0 && (
          <span
            className="badge badge-phoenix badge-phoenix-danger position-absolute"
            style={{ top: 2, right: 2, fontSize: 9, padding: "2px 5px" }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </a>
      <div
        className="dropdown-menu dropdown-menu-end notification-dropdown-menu py-0 shadow border navbar-dropdown-caret"
        aria-labelledby="navbarDropdownNotfication"
      >
        <div className="card position-relative border-0">
          <div className="card-header p-2">
            <div className="d-flex justify-content-between align-items-center">
              <h5 className="text-body-emphasis mb-0">{t("notifications.title")}</h5>
              {unreadCount > 0 && (
                <button
                  className="btn btn-link p-0 fs-9 fw-normal"
                  type="button"
                >
                  {t("notifications.markAllRead")}
                </button>
              )}
            </div>
          </div>
          <div className="card-body p-0">
            <div className="scrollbar-overlay" style={{ height: "27rem" }}>
              {notifications.map((notif) => (
                <NotificationItem key={notif.id} {...notif} />
              ))}
            </div>
          </div>
          <div className="card-footer p-0 border-top border-translucent border-0">
            <div className="my-2 text-center fw-bold fs-10 text-body-tertiary">
              <NavLink className="fw-bolder" to="/parametres/notifications">
                {t("notifications.viewHistory")}
              </NavLink>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
};

// Dropdown profil utilisateur
// Entrée du menu utilisateur.
// `soon` = route pas encore implémentée → rendue désactivée (pas de 404).
const UserMenuItem = ({ icon, label, to, soon = false }) => {
  const { t } = useTranslation();
  if (soon) {
    return (
      <li className="nav-item">
        <span
          className="nav-link px-3 d-block"
          style={{ opacity: 0.5, cursor: "not-allowed" }}
        >
          <span className="me-2 text-body align-bottom" data-feather={icon} />
          {label}
          <span className="badge ms-2 badge-phoenix badge-phoenix-info nav-link-badge">
            {t("nav.soon")}
          </span>
        </span>
      </li>
    );
  }
  return (
    <li className="nav-item">
      <NavLink className="nav-link px-3 d-block" to={to}>
        <span className="me-2 text-body align-bottom" data-feather={icon} />
        {label}
      </NavLink>
    </li>
  );
};

const UserDropdown = ({ user = {} }) => {
  const navigate = useNavigate();
  const { refreshToken } = useStateContext();
  const { t } = useTranslation();
  const { name = t("userMenu.defaultName"), role = t("userMenu.defaultRole"), avatar = null } = user;
  const initials = name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = () => {
    // appel API logout + clear tokens

    const payload = {
      refresh: refreshToken,
    };

    axiosClient
      .post("/auth/logout/", payload)
      .then(() => {
        localStorage.removeItem("ACCESS_TOKEN");
        localStorage.removeItem("REFRESH_TOKEN");
        navigate("/login");
      })
      .catch((err) => {
        console.log(err);
      });
  };

  return (
    <li className="nav-item dropdown">
      <a
        className="nav-link lh-1 pe-0"
        id="navbarDropdownUser"
        href="#!"
        role="button"
        data-bs-toggle="dropdown"
        data-bs-auto-close="outside"
        aria-haspopup="true"
        aria-expanded="false"
      >
        <div className="avatar avatar-l">
          {avatar ? (
            <img className="rounded-circle" src={avatar} alt={name} />
          ) : (
            <div className="avatar-name rounded-circle bg-primary">
              <span className="text-white">{initials}</span>
            </div>
          )}
        </div>
      </a>
      <div
        className="dropdown-menu dropdown-menu-end navbar-dropdown-caret py-0 dropdown-profile shadow border"
        aria-labelledby="navbarDropdownUser"
      >
        <div className="card position-relative border-0">
          <div className="card-body p-0">
            <div className="text-center pt-4 pb-3">
              <div className="avatar avatar-xl">
                {avatar ? (
                  <img className="rounded-circle" src={avatar} alt={name} />
                ) : (
                  <div className="avatar-name rounded-circle bg-primary">
                    <span className="fs-5 text-white">{initials}</span>
                  </div>
                )}
              </div>
              <h6 className="mt-2 text-body-emphasis">{name}</h6>
              <p className="fs-10 text-body-tertiary mb-0">{role}</p>
            </div>
          </div>
          <div className="overflow-auto scrollbar" style={{ height: "10rem" }}>
            <ul className="nav d-flex flex-column mb-2 pb-1">
              <UserMenuItem
                icon="user"
                label={t("userMenu.myProfile")}
                to="/parametres/profil"
                soon
              />
              <UserMenuItem
                icon="pie-chart"
                label={t("userMenu.dashboard")}
                to="/dashboard"
              />
              <UserMenuItem
                icon="briefcase"
                label={t("userMenu.myOrganisation")}
                to="/parametres/organisation"
                soon
              />
              <UserMenuItem
                icon="settings"
                label={t("userMenu.settings")}
                to="/parametres"
                soon
              />
              <UserMenuItem
                icon="help-circle"
                label={t("userMenu.helpCenter")}
                to="/aide"
                soon
              />
              <UserMenuItem
                icon="credit-card"
                label={t("userMenu.subscription")}
                to="/parametres/abonnement"
                soon
              />
            </ul>
          </div>
          <div className="card-footer p-0 border-top border-translucent">
            <div className="px-3 my-3">
              <button
                className="btn btn-phoenix-secondary d-flex flex-center w-100"
                onClick={handleLogout}
              >
                <span className="me-2" data-feather="log-out" />
                {t("userMenu.logout")}
              </button>
            </div>
            <div className="mb-2 text-center fw-bold fs-10 text-body-quaternary">
              <a className="text-body-quaternary me-1" href="#!">
                {t("userMenu.privacy")}
              </a>
              •
              <a className="text-body-quaternary mx-1" href="#!">
                {t("userMenu.terms")}
              </a>
              •
              <a className="text-body-quaternary ms-1" href="#!">
                {t("userMenu.cookies")}
              </a>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
};

// ============================================================
// SÉLECTEUR DE LANGUE
// ============================================================

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const current = i18n.language?.startsWith("en") ? "en" : "fr";

  const changeLanguage = (lng) => {
    i18n.changeLanguage(lng);
  };

  return (
    <li className="nav-item dropdown">
      <a
        className="nav-link position-relative d-flex align-items-center gap-2 px-2"
        href="#!"
        role="button"
        data-bs-toggle="dropdown"
        aria-haspopup="true"
        aria-expanded="false"
      >
        <span className="fas fa-globe fs-7" />
        <span className="fw-semibold fs-9 text-uppercase">{current}</span>
      </a>
      <div className="dropdown-menu dropdown-menu-end py-2">
        <button
          className={`dropdown-item w-100 text-start ${current === "fr" ? "active" : ""}`}
          type="button"
          onClick={() => changeLanguage("fr")}
        >
          Français
        </button>
        <button
          className={`dropdown-item w-100 text-start ${current === "en" ? "active" : ""}`}
          type="button"
          onClick={() => changeLanguage("en")}
        >
          English
        </button>
      </div>
    </li>
  );
};

// ============================================================
// NAVBAR TRADEFLOW AFRICA
// ============================================================

const Navbar = ({ alerts = {}, user = {} }) => {
  const { t } = useTranslation();
  // Déclenche feather.replace() après chaque render pour activer les icônes
  useEffect(() => {
    if (typeof feather !== "undefined") {
      feather.replace();
    }
  });

  return (
    <>
      {/* Sidebar incluse ici comme dans le template original */}
      <Sidebar alerts={alerts} />

      <nav
        className="navbar navbar-top fixed-top navbar-expand"
        id="navbarDefault"
      >
        <div className="collapse navbar-collapse justify-content-between">
          {/* ── GAUCHE : Logo + Hamburger ─────────────── */}
          <div className="navbar-logo">
            <button
              className="btn navbar-toggler navbar-toggler-humburger-icon hover-bg-transparent"
              type="button"
              data-bs-toggle="collapse"
              data-bs-target="#navbarVerticalCollapse"
              aria-controls="navbarVerticalCollapse"
              aria-expanded="false"
              aria-label={t("navbar.openNavigation")}
            >
              <span className="navbar-toggle-icon">
                <span className="toggle-line" />
              </span>
            </button>
            <NavLink className="navbar-brand me-1 me-sm-3" to="/dashboard">
              <div className="d-flex align-items-center">
                {/* <span
                  data-feather="globe"
                  className="text-warning me-2"
                  style={{ width: 27, height: 27 }}
                /> */}
                <img
                  src="/assets/img/logo.png"
                  alt="TradeFlow Africa"
                  width={45}
                  height={45}
                />
                <h5 className="logo-text ms-1 d-none d-sm-block text-primary fw-bold">
                  TradeFlow
                </h5>
              </div>
            </NavLink>
          </div>

          {/* ── CENTRE : Barre de recherche ───────────── */}
          <div
            className="search-box navbar-top-search-box d-none d-lg-block"
            data-list='{"valueNames":["title"]}'
            style={{ width: "25rem" }}
          >
            <form
              className="position-relative"
              data-bs-toggle="search"
              data-bs-display="static"
            >
              <input
                className="form-control search-input fuzzy-search rounded-pill form-control-sm"
                type="search"
                placeholder={t("navbar.searchPlaceholder")}
                aria-label={t("navbar.searchAria")}
              />
              <span className="fas fa-search search-box-icon" />
            </form>
            <div
              className="btn-close position-absolute end-0 top-50 translate-middle cursor-pointer shadow-none"
              data-bs-dismiss="search"
            >
              <button className="btn btn-link p-0" aria-label={t("navbar.close")} />
            </div>
            <div className="dropdown-menu border start-0 py-0 overflow-hidden w-100">
              <div className="scrollbar-overlay" style={{ maxHeight: "30rem" }}>
                <div className="list pb-3">
                  <h6 className="dropdown-header text-body-highlight fs-9 border-bottom border-translucent py-2 lh-sm">
                    {t("navbar.recentSearches")}
                  </h6>
                  <div className="py-2">
                    <a className="dropdown-item" href="#!">
                      <div className="d-flex align-items-center">
                        <div className="fw-normal text-body-highlight title">
                          <span
                            className="fa-solid fa-clock-rotate-left me-2"
                            data-fa-transform="shrink-2"
                          />
                          TFA-2025-0042
                        </div>
                      </div>
                    </a>
                    <a className="dropdown-item" href="#!">
                      <div className="d-flex align-items-center">
                        <div className="fw-normal text-body-highlight title">
                          <span
                            className="fa-solid fa-clock-rotate-left me-2"
                            data-fa-transform="shrink-2"
                          />
                          BESCO Transitaires
                        </div>
                      </div>
                    </a>
                  </div>
                  <hr className="my-0" />
                  <h6 className="dropdown-header text-body-highlight fs-9 border-bottom border-translucent py-2 lh-sm">
                    {t("navbar.recentExpeditions")}
                  </h6>
                  <div className="py-2">
                    <a
                      className="dropdown-item py-2 d-flex align-items-center"
                      href="#!"
                    >
                      <div className="flex-1">
                        <h6 className="mb-0 text-body-highlight title">
                          TFA-2025-0042
                        </h6>
                        <p className="fs-10 mb-0 text-body-tertiary">
                          <span className="fw-medium">
                            Shanghai → Cotonou • En mer
                          </span>
                        </p>
                      </div>
                    </a>
                    <a
                      className="dropdown-item py-2 d-flex align-items-center"
                      href="#!"
                    >
                      <div className="flex-1">
                        <h6 className="mb-0 text-body-highlight title">
                          TFA-2025-0041
                        </h6>
                        <p className="fs-10 mb-0 text-body-tertiary">
                          <span className="fw-medium">
                            Hambourg → Cotonou • En dédouanement
                          </span>
                        </p>
                      </div>
                    </a>
                  </div>
                  <hr className="my-0" />
                  <h6 className="dropdown-header text-body-highlight fs-9 border-bottom border-translucent py-2 lh-sm">
                    {t("navbar.partners")}
                  </h6>
                  <div className="py-2">
                    <a className="dropdown-item" href="#!">
                      <div className="fw-normal text-body-highlight title">
                        <span
                          className="fa-solid fa-link me-2 text-body"
                          data-fa-transform="shrink-2"
                        />
                        BESCO Cotonou — Transitaire
                      </div>
                    </a>
                    <a className="dropdown-item" href="#!">
                      <div className="fw-normal text-body-highlight title">
                        <span
                          className="fa-solid fa-link me-2 text-body"
                          data-fa-transform="shrink-2"
                        />
                        DHL Express Bénin — Transporteur
                      </div>
                    </a>
                  </div>
                  <hr className="my-0" />
                  <div className="text-center py-2">
                    <p className="fallback fw-bold fs-7 d-none">
                      {t("navbar.noResult")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── DROITE : Actions + Profil ─────────────── */}
          <ul className="navbar-nav navbar-nav-icons flex-row">
            {/* Sélecteur de langue */}
            <LanguageSwitcher />

            {/* Toggle Dark/Light mode */}
            <li className="nav-item">
              <div className="theme-control-toggle fa-icon-wait px-2">
                <input
                  className="form-check-input ms-0 theme-control-toggle-input"
                  type="checkbox"
                  data-theme-control="phoenixTheme"
                  defaultValue="dark"
                  id="themeControlToggle"
                />
                <label
                  className="mb-0 theme-control-toggle-label theme-control-toggle-light"
                  htmlFor="themeControlToggle"
                  data-bs-toggle="tooltip"
                  data-bs-placement="left"
                  data-bs-title={t("navbar.darkMode")}
                  style={{ height: 32, width: 32 }}
                >
                  <span className="icon" data-feather="moon" />
                </label>
                <label
                  className="mb-0 theme-control-toggle-label theme-control-toggle-dark"
                  htmlFor="themeControlToggle"
                  data-bs-toggle="tooltip"
                  data-bs-placement="left"
                  data-bs-title={t("navbar.lightMode")}
                  style={{ height: 32, width: 32 }}
                >
                  <span className="icon" data-feather="sun" />
                </label>
              </div>
            </li>

            {/* Recherche mobile */}
            <li className="nav-item d-lg-none">
              <a
                className="nav-link"
                href="#"
                data-bs-toggle="modal"
                data-bs-target="#searchBoxModal"
              >
                <span className="d-block" style={{ height: 20, width: 20 }}>
                  <span
                    data-feather="search"
                    style={{ height: 19, width: 19, marginBottom: 2 }}
                  />
                </span>
              </a>
            </li>

            {/* Notifications */}
            <NotificationsDropdown alerts={alerts} />

            {/* Raccourci : Nouvelle expédition */}
            {/* <li className="nav-item d-none d-sm-flex align-items-center">
              <NavLink
                className="nav-link d-flex align-items-center"
                to="/expeditions/nouvelle"
                data-bs-toggle="tooltip"
                data-bs-placement="left"
                data-bs-title="Nouvelle expédition"
              >
                <span data-feather="plus-circle" className="icon-sm" />
              </NavLink>
            </li> */}

            {/* Profil utilisateur */}
            <UserDropdown user={user} />
          </ul>
        </div>
      </nav>
    </>
  );
};

export default Navbar;
