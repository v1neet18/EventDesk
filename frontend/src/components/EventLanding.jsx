const fonts = {
  system: "system-ui, sans-serif",
  serif: "Georgia, serif",
  mono: '"Courier New", monospace',
};

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
});

export default function EventLanding({ event, landing }) {
  return (
    <article
      className="landing-preview"
      style={{
        "--landing-accent": landing.accentColor,
        "--landing-background": landing.backgroundColor,
        fontFamily: fonts[landing.font] ?? fonts.system,
      }}
    >
      <header className="landing-hero">
        {landing.bannerUrl && <img className="landing-banner" src={landing.bannerUrl} alt="" referrerPolicy="no-referrer" />}
        <div className="landing-hero-copy">
          <p>{event.category}</p>
          <h2>{landing.heading || event.name}</h2>
        </div>
      </header>
      <dl className="landing-facts">
        <div><dt>When</dt><dd>{dateFormat.format(new Date(event.startsAt))}</dd></div>
        <div><dt>{event.mode === "online" ? "Format" : "Where"}</dt><dd>{event.mode === "online" ? "Online event" : event.location}</dd></div>
      </dl>
      <div className="landing-content">
        <section className="landing-intro">
          <h3>Overview</h3>
          <p>{landing.summary || event.description}</p>
          {landing.highlights && <p className="landing-highlights">{landing.highlights}</p>}
        </section>
        {landing.sections.map((section) => (
          <section key={section.key}>
            <h3>{section.heading}</h3>
            {section.content && <p>{section.content}</p>}
          </section>
        ))}
      </div>
    </article>
  );
}
