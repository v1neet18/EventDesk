import { Link } from "react-router-dom";

export default function Brand() {
  return (
    <Link className="brand" to="/" aria-label="EventDesk home">
      <span aria-hidden="true">E</span>
      EventDesk
    </Link>
  );
}
