"use strict";

const prefix = "hvacora:";
const read = (key) => localStorage.getItem(prefix + key);
const write = (key, value) => localStorage.setItem(prefix + key, value);

function openHttps(value) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.username || url.password) return false;
  const link = document.createElement("a");
  link.href = url.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.click();
  return true;
}

function printReport({title, text}) {
  const page = window.open("", "_blank");
  if (!page) return false;
  page.opener = null;
  page.document.title = title;
  const report = page.document.createElement("pre");
  report.dir = "auto";
  report.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;font:16px/1.65 system-ui;margin:32px";
  report.textContent = text;
  page.document.body.append(report);
  page.focus();
  page.print();
  return true;
}

window.hvacoraInvoke = async (channel, method, encoded) => {
  try {
    const data = JSON.parse(encoded);
    let value = null;
    switch (channel + "/" + method) {
      case "hvacora/app_settings/loadProfileName": value = read("profile"); break;
      case "hvacora/app_settings/saveProfileName": write("profile", data.trim()); break;
      case "hvacora/app_settings/loadLanguage": value = read("language"); break;
      case "hvacora/app_settings/saveLanguage": write("language", data); break;
      case "hvacora/app_settings/loadSeason": {
        const month = Number(new Intl.DateTimeFormat("en-u-ca-persian", {month:"numeric"}).format(new Date()));
        value = {autumn: month >= 7 && month <= 9, effects: read("seasonEffects") !== "false"};
        break;
      }
      case "hvacora/app_settings/saveSeasonEffects": write("seasonEffects", String(data)); break;
      case "hvacora/references/open": value = openHttps(data); break;
      case "hvacora/chatgpt/open": value = openHttps("https://chatgpt.com/"); break;
      case "hvacora/report_clipboard/copy": await navigator.clipboard.writeText(data); break;
      case "hvacora/report_pdf/export": printReport(data); value = false; break;
      case "hvacora/service_report/loadDraft": value = read("draft") ?? "[]"; break;
      case "hvacora/service_report/saveDraft": write("draft", data); break;
      case "hvacora/service_report/listArchivedReports":
        value = JSON.parse(read("archive") ?? "[]");
        break;
      case "hvacora/service_report/saveArchivedReport": {
        const archive = JSON.parse(read("archive") ?? "[]");
        const index = archive.findIndex((entry) => entry.id === data.id);
        if (data.id && index < 0) return JSON.stringify({error:"INVALID_REPORT"});
        const id = data.id ?? crypto.randomUUID();
        const entry = {id, record:data.record};
        if (index < 0) archive.push(entry); else archive[index] = entry;
        write("archive", JSON.stringify(archive));
        value = id;
        break;
      }
      default: return JSON.stringify({error:"UNAVAILABLE"});
    }
    return JSON.stringify({value});
  } catch {
    return JSON.stringify({error:"WEB_OPERATION_FAILED"});
  }
};
