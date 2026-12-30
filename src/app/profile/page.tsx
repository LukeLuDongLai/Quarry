import Link from "next/link";
import { connection } from "next/server";
import { getAppData, type AppData } from "@/core/db/client.ts";
import { diffProfiles } from "@/core/profile/diff.ts";
import { getDraft, type Draft } from "@/core/profile/draft.ts";
import type { Profile } from "@/core/profile/schemas.ts";
import { passageRanges } from "@/core/profile/sources.ts";
import { currentVersion, cvTexts, listVersions, type CvFile, type VersionSummary } from "@/core/profile/versions.ts";
import { ActionButton } from "../action-button.tsx";
import { PageMain } from "../page-main.tsx";
import { Sidebar } from "../sidebar.tsx";
import { confirmDraftAction, discardDraftAction, startEditAction } from "./actions.ts";
import type { CvTexts } from "./cv-pane.tsx";
import { ProfileView } from "./profile-view.tsx";
import { ReviewForm } from "./review-form.tsx";
import { fileLabels } from "./source-note.tsx";
import { UploadForm } from "./upload-form.tsx";

export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  await connection();
  const { step } = await searchParams;
  const app = getAppData();
  const draft = getDraft(app);
  const current = currentVersion(app);

  if (draft && step === "review")
    return (
      <>
        <Sidebar current="profile" />
        <ReviewForm key={draft.createdAt} createdAt={draft.createdAt} initial={draft.data} {...cvTextsOf(app, draft)} />
      </>
    );
  if (draft && step === "confirm") return <ConfirmStep draft={draft} current={current} />;

  const waiting = draft && (
    <section className="card" aria-label="Draft">
      <p>A draft is waiting for your review.</p>
      <div className="actions">
        <Link className="button primary" href="/profile?step=review">Continue the draft</Link>
        <ActionButton action={discardDraftAction}>Discard the draft</ActionButton>
      </div>
    </section>
  );
  if (current)
    return (
      <ProfileView profile={current.data} {...cvTextsOf(app, current)} versions={<Versions versions={listVersions(app)} />} notice={waiting}
        actions={!draft && <ActionButton action={startEditAction}>Edit the profile</ActionButton>} />
    );
  return (
    <>
      <Sidebar current="profile" />
      <PageMain title="Profile">
        {waiting ?? <UploadForm />}
        <p className="after-card">No profile is confirmed yet.</p>
      </PageMain>
    </>
  );
}

function cvTextsOf(app: AppData, { data, files }: { data: Profile; files: CvFile[] }): CvTexts {
  const texts = cvTexts(app, files);
  const labels = fileLabels(files);
  return { cvs: texts.map(({ sha256, text }) => ({ sha256, name: labels[sha256], text })), ranges: passageRanges(data, texts) };
}

/** The current version, and the earlier ones folded away: every edit adds one, and they are rarely needed. */
function Versions({ versions: [current, ...earlier] }: { versions: VersionSummary[] }) {
  return (
    <div className="versions">
      <ul aria-label="Versions"><Version version={current} current /></ul>
      {earlier.length > 0 && (
        <details>
          <summary>{earlier.length} earlier version{earlier.length > 1 && "s"}</summary>
          <ul aria-label="Earlier versions">{earlier.map((version) => <Version key={version.number} version={version} />)}</ul>
        </details>
      )}
    </div>
  );
}

function Version({ version: { number, confirmedAt, files }, current }: { version: VersionSummary; current?: boolean }) {
  return (
    <li>
      <strong>Version {number}{current && ", current"}</strong>
      <p>Confirmed on {new Date(confirmedAt).toLocaleDateString("en-GB", { dateStyle: "long" })}</p>
      <p>{Object.values(fileLabels(files)).join(", ")}</p>
    </li>
  );
}

function ConfirmStep({ draft, current }: { draft: Draft; current: ReturnType<typeof currentVersion> }) {
  const changes = current && diffProfiles(current.data, draft.data);
  const actions = (
    <>
      <Link className="button" href="/profile?step=review">Back to the draft</Link>
      <ActionButton primary action={confirmDraftAction.bind(null, draft.createdAt)}>Confirm as version {(current?.number ?? 0) + 1}</ActionButton>
    </>
  );
  return (
    <>
      <Sidebar current="profile" />
      <PageMain title="Confirm the draft" actions={actions}>
        {!changes ? <p className="card">This is the first version, so there is nothing to compare it with.</p>
          : changes.length === 0 ? <p className="card">Nothing changed since version {current.number}.</p>
          : (
            <section className="card" aria-label="Changes">
              <h2>Changes since version {current.number}</h2>
              <ul className="changes">
                {changes.map(({ section, kind, item, fields }, i) => (
                  <li key={i}>
                    {section} {kind}: <strong>{item}</strong>
                    {fields.length > 0 && <ul>{fields.map(({ field, before, after }) => <li key={field}>{field}: {before || "empty"} → {after || "empty"}</li>)}</ul>}
                  </li>
                ))}
              </ul>
            </section>
          )}
      </PageMain>
    </>
  );
}
