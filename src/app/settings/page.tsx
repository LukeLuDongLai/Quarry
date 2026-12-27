import { ResetDialog } from "./reset-dialog.tsx";

export default function SettingsPage() {
  return (
    <>
      <h1>Settings</h1>
      <h2>Reset</h2>
      <p>Start again from nothing. Single profile versions cannot be deleted.</p>
      <ResetDialog />
    </>
  );
}
