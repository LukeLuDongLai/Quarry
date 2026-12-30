import { PageMain } from "../page-main.tsx";
import { Sidebar } from "../sidebar.tsx";
import { ResetDialog } from "./reset-dialog.tsx";

export default function SettingsPage() {
  return (
    <>
      <Sidebar current="settings" />
      <PageMain title="Settings">
        <section className="card" aria-labelledby="reset">
          <h2 id="reset">Reset</h2>
          <p>Start again from nothing. Single profile versions cannot be deleted.</p>
          <ResetDialog />
        </section>
      </PageMain>
    </>
  );
}
