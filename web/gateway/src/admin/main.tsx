/** The admin site's entry: renders the site into #root (admin.html). */

import "@nl/tokens/tokens.css";
import "@nl/ui/scrollbars.css";
import "../shared/base.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { localeFor, storedLocale } from "@nl/ui/i18n";
import { fakeAdminGateway } from "../shared/fake";
import { I18nProvider } from "../shared/i18n";
import { AdminSite } from "./AdminSite";

// Until Stage 2, a fake gateway seeded in the language the page opens in.
const gateway = fakeAdminGateway(storedLocale() ?? localeFor(navigator.language));

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <I18nProvider>
        <AdminSite gateway={gateway} />
      </I18nProvider>
    </StrictMode>,
  );
}
