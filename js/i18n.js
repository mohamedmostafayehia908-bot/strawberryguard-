// i18n.js — English-only constants (Arabic removed)
// All strings are now hardcoded in English throughout the application.
// This file is kept for backward-compatibility imports only.

export function getLang() { return "en"; }
export function setLang() { return "en"; }
export function t(key) {
  const STRINGS = {
    appName: "StrawberryGuard",
    subtitle: "Smart Packaging Research Platform",
    nav_dashboard: "Dashboard",
    nav_new: "New Session",
    nav_sessions: "Session History",
    nav_experiments: "Experiments & Samples",
    nav_pvi: "PVI Analysis",
    nav_calibration: "Calibration & QC",
    nav_results: "Results & Comparison",
    nav_io: "Import & Export",
    nav_info: "Project Info & Design",
    allExperiments: "All Experiments",
    arduinoDisconnected: "Arduino: Disconnected",
    arduinoConnected: "Arduino: Connected",
    overdueAlert: "Overdue",
    dashTitle: "Experimental Dashboard",
    dashSub: "Live metrics from saved database records. Every measurement session is preserved permanently.",
    startSession: "Start New Session",
    createExperiment: "Create Experiment",
    kpi_experiments: "Experiments",
    kpi_samples: "Total Samples",
    kpi_sessions: "Saved Sessions",
    kpi_drafts: "Drafts",
    kpi_latestTemp: "Latest Temperature",
    kpi_latestHum: "Latest Humidity",
    noDataTitle: "No Experimental Data Yet",
    noDataDesc: "Create your first controlled experiment and add Prototype and Control samples to begin recording sessions.",
    loading: "Loading...",
    save: "Save",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    exportPng: "Download PNG",
    exportCsv: "Export CSV",
    prototype: "Prototype",
    control: "Control",
    custom: "Custom",
    draft: "Draft",
    saved: "Saved",
    active: "Active",
    archived: "Archived",
    manualLabel: "Manual Entry",
    demoLabel: "DEMO / SIMULATED",
  };
  return STRINGS[key] ?? key;
}
