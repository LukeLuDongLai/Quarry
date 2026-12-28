import Link from "next/link";
import { connection } from "next/server";
import { getAppData } from "@/core/db/client.ts";
import { diffProfiles } from "@/core/profile/diff.ts";
import { getDraft, type Draft } from "@/core/profile/draft.ts";
import { currentVersion, listVersions, type VersionSummary } from "@/core/profile/versions.ts";
import { ActionButton } from "../action-button.tsx";
import { confirmDraftAction, discardDraftAction, startEditAction } from "./actions.ts";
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
        <h1>Review the draft</h1>
        <p><Link href="/profile">Back to the profile</Link></p>
        <ReviewForm key={draft.createdAt} createdAt={draft.createdAt} initial={draft.data} labels={fileLabels(draft.files)} />
      </>
    );
  if (draft && step === "confirm") return <ConfirmStep draft={draft} current={current} />;

  const earlier = listVersions(app).slice(1);
  return (
    <>
      <h1>Profile</h1>
      {draft ? (
        <section aria-label="Draft">
          <p>A draft is waiting for your review.</p>
          <div className="row">
            <Link href="/profile?step=review">Continue the draft</Link>
            <ActionButton action={discardDraftAction}>Discard the draft</ActionButton>
          </div>
        </section>
      ) : current ? (
        <ActionButton action={startEditAction}>Edit the profile</ActionButton>
      ) : (
        <UploadForm />
      )}
      {current ? (
        <section aria-label="Current version">
          <h2>Version {current.number}</h2>
          <VersionFacts version={current} />
          <ProfileView profile={current.data} labels={fileLabels(current.files)} />
        </section>
      ) : (
        <p>No profile is confirmed yet.</p>
      )}
      {earlier.length > 0 && (
        <section aria-label="Earlier versions">
          <h2>Earlier versions</h2>
          <ul>{earlier.map((version) => <li key={version.number}>Version {version.number}<VersionFacts version={version} /></li>)}</ul>
        </section>
      )}
    </>
  );
}

function VersionFacts({ version }: { version: VersionSummary }) {
  return (
    <p className="source">
      Confirmed on {new Date(version.confirmedAt).toLocaleDateString("en-GB", { dateStyle: "long" })}, from {Object.values(fileLabels(version.files)).join(", ")}
    </p>
  );
}

function ConfirmStep({ draft, current }: { draft: Draft; current: ReturnType<typeof currentVersion> }) {
  const changes = current && diffProfiles(current.data, draft.data);
  return (
    <>
      <h1>Confirm the draft</h1>
      {!changes ? <p>This is the first version, so there is nothing to compare it with.</p>
        : changes.length === 0 ? <p>Nothing changed since version {current.number}.</p>
        : (
          <section aria-label="Changes">
            <h2>Changes since version {current.number}</h2>
            <ul>
              {changes.map(({ section, kind, item, fields }, i) => (
                <li key={i}>
                  {section} {kind}: {item}
                  {fields.length > 0 && <ul>{fields.map(({ field, before, after }) => <li key={field}>{field}: {before || "empty"} → {after || "empty"}</li>)}</ul>}
                </li>
              ))}
            </ul>
          </section>
        )}
      <div className="row">
        <Link href="/profile?step=review">Back to the draft</Link>
        <ActionButton action={confirmDraftAction.bind(null, draft.createdAt)}>Confirm as version {(current?.number ?? 0) + 1}</ActionButton>
      </div>
    </>
  );
}
