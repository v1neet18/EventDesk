const fonts = {
  system: "system-ui, sans-serif",
  serif: "Georgia, serif",
  mono: '"Courier New", monospace',
};

const dateFormat = new Intl.DateTimeFormat(undefined, {
  weekday: "short", month: "long", day: "numeric", hour: "numeric", minute: "2-digit",
});

export default function EventLanding({ event, landing, publicPage = false }) {
  const Title = publicPage ? "h1" : "h2";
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
          {event.logoUrl && <img className="event-logo" src={event.logoUrl} alt="" />}
          <p>{event.category}</p>
          <Title>{landing.heading || event.name}</Title>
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
