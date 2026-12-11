import { useId } from "react";

function RegistrationField({ field }) {
  const id = useId();
  const label = <>{field.label}{field.required && <span aria-hidden="true"> *</span>}</>;
  const common = { id, name: field.key, required: field.required };
  const options = field.options ?? [];

  if (field.type === "radio" || field.type === "checkbox") {
    return (
      <fieldset className="registration-choice">
        <legend>{label}</legend>
        {options.map((option, index) => (
          <label key={index}>
            <input type={field.type} name={field.key} value={option} required={field.type === "radio" && field.required} />
            {option}
          </label>
        ))}
      </fieldset>
    );
  }

  let control;
  if (field.type === "textarea") {
    control = <textarea {...common} rows={3} />;
  } else if (field.type === "select") {
    control = <select {...common} defaultValue=""><option value="">Choose an option</option>
      {options.map((option, index) => <option key={index} value={option}>{option}</option>)}
    </select>;
  } else {
    control = <input {...common} type={field.type === "phone" ? "tel" : field.type}
      pattern={field.type === "phone" ? "[+]?[0-9]{7,15}" : undefined}
      step={field.type === "number" ? "any" : undefined}
    />;
  }

  return <label htmlFor={id}>{label}{control}</label>;
}

export default function RegistrationFields({ fields }) {
  return fields.map((field) => <RegistrationField key={`${field.key}-${field.type}`} field={field} />);
}
