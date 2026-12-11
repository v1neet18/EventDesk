import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Brand from "../components/Brand.jsx";
import EventLanding from "../components/EventLanding.jsx";
import { eventApi } from "../services/events.js";

const sectionTypes = {
  about: "About the event",
  schedule: "Event schedule",
  speakers: "Speakers and guests",
  sponsors: "Sponsors",
  venue: "Venue details",
  faq: "Frequently asked questions",
  contact: "Contact information",
};

function createLanding(event, saved) {
  return {
    heading: event.name,
    summary: event.description,
    highlights: "",
    bannerUrl: "",
    accentColor: "#5238b5",
    backgroundColor: "#f8f7fc",
    font: "system",
    sections: [],
    ...saved,
  };
}

export default function LandingBuilderPage() {
  const { eventId } = useParams();
  const [event, setEvent] = useState(null);
  const [landing, setLanding] = useState(null);
  const [sectionType, setSectionType] = useState("about");
  const fileInput = useRef(null);
  const [bannerFile, setBannerFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [pending, setPending] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const result = await eventApi.landing(eventId, controller.signal);
        if (controller.signal.aborted) return;
        setEvent(result.event);
        setLanding(createLanding(result.event, result.landing));
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      }
    }

    load();
    return () => controller.abort();
  }, [eventId]);

  useEffect(() => {
    if (previewUrl) return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function update(changes) {
    setSaved(false);
    setLanding((current) => ({ ...current, ...changes }));
  }

  function editSection(index, changes) {
    update({ sections: landing.sections.map((section, i) => i === index ? { ...section, ...changes } : section) });
  }

  function moveSection(index, offset) {
    const sections = [...landing.sections];
    const target = index + offset;
    [sections[index], sections[target]] = [sections[target], sections[index]];
    update({ sections });
  }

  function selectBanner(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError(new Error("Choose a JPEG, PNG, or WebP image up to 5 MB."));
      event.target.value = "";
      return;
    }
    setError(null);
    setSaved(false);
    setBannerFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  function removeBanner() {
    setBannerFile(null);
    setPreviewUrl("");
    setError(null);
    if (fileInput.current) fileInput.current.value = "";
    update({ bannerUrl: "" });
  }

  function clearPreview() {
    setBannerFile(null);
    setPreviewUrl("");
    if (fileInput.current) fileInput.current.value = "";
  }

  async function save(formEvent) {
    formEvent.preventDefault();
    setPending(true);
    setSaved(false);
    setError(null);
    try {
      const body = new FormData();
      body.append("landing", JSON.stringify(landing));
      if (bannerFile) body.append("banner", bannerFile);
      const result = await eventApi.saveLanding(eventId, body);
      setLanding(createLanding(event, result.landing));
      clearPreview();
      setSaved(true);
    } catch (error) {
      setError(error);
    } finally {
      setPending(false);
    }
  }

  if (loadError) return <main className="shell"><Brand /><p role="alert">{loadError}</p><Link to="/dashboard">Back to dashboard</Link></main>;
  if (!landing) return <main className="shell" role="status">Loading landing page…</main>;

  return (
    <main className="shell builder-shell">
      <Brand />
      <p><Link to="/dashboard">Back to dashboard</Link></p>
      <h1>Landing page builder</h1>
      <p>{event.name}</p>
      <div className="builder-grid">
        <form onSubmit={save}>
          <fieldset disabled={pending}>
            <label>Page heading<input value={landing.heading} onChange={(e) => update({ heading: e.target.value })} maxLength={120} required /></label>
            <label>Event description<textarea value={landing.summary} onChange={(e) => update({ summary: e.target.value })} rows={4} maxLength={4000} required /></label>
            <label>Highlights<textarea value={landing.highlights} onChange={(e) => update({ highlights: e.target.value })} rows={3} maxLength={1200} /></label>
            <div className="banner-picker">
              <label>
                Banner image
                <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={selectBanner} />
              </label>
              <small>JPEG, PNG, or WebP · Up to 5 MB · Landscape images work best</small>
              {(bannerFile || landing.bannerUrl) && (
                <button type="button" onClick={removeBanner}>Remove banner</button>
              )}
              {bannerFile && <small>{bannerFile.name} · Uploads when you save</small>}
            </div>
            <div className="builder-colors">
              <label>Accent<input type="color" value={landing.accentColor} onChange={(e) => update({ accentColor: e.target.value })} /></label>
              <label>Background<input type="color" value={landing.backgroundColor} onChange={(e) => update({ backgroundColor: e.target.value })} /></label>
              <label>Font<select value={landing.font} onChange={(e) => update({ font: e.target.value })}><option value="system">Sans serif</option><option value="serif">Serif</option><option value="mono">Monospace</option></select></label>
            </div>
            <h2>Sections</h2>
            {landing.sections.map((section, index) => (
              <div className="builder-section" key={section.key}>
                <label>Section heading<input value={section.heading} onChange={(e) => editSection(index, { heading: e.target.value })} maxLength={120} required /></label>
                <label>Content<textarea value={section.content} onChange={(e) => editSection(index, { content: e.target.value })} maxLength={4000} rows={3} /></label>
                <div className="builder-actions">
                  <button type="button" aria-label={`Move section ${index + 1} up`} disabled={index === 0} onClick={() => moveSection(index, -1)}>Move up</button>
                  <button type="button" aria-label={`Move section ${index + 1} down`} disabled={index === landing.sections.length - 1} onClick={() => moveSection(index, 1)}>Move down</button>
                  <button type="button" aria-label={`Remove section ${index + 1}`} onClick={() => update({ sections: landing.sections.filter((_, i) => i !== index) })}>Remove</button>
                </div>
              </div>
            ))}
            <div className="builder-actions">
              <label>Section type<select value={sectionType} onChange={(e) => setSectionType(e.target.value)}>
                {Object.entries(sectionTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select></label>
              <button type="button" disabled={landing.sections.length >= 12} onClick={() => update({ sections: [...landing.sections, { key: crypto.randomUUID(), type: sectionType, heading: sectionTypes[sectionType], content: "" }] })}>Add section</button>
            </div>
            <button type="submit">{pending ? "Saving…" : "Save landing page"}</button>
          </fieldset>
          {saved && <p role="status">Landing page saved.</p>}
          {error && <div role="alert" className="form-error">
            <p>{error.message}</p>
            {error.details?.map(({ field, message }, index) => <p key={`${field}-${index}`}>{message}</p>)}
          </div>}
        </form>
        <aside aria-label="Live preview">
          <h2>Live preview</h2>
          <EventLanding event={event} landing={bannerFile ? { ...landing, bannerUrl: previewUrl } : landing} />
        </aside>
      </div>
    </main>
  );
}
