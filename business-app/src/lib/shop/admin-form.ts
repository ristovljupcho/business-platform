export interface AdminField {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "select" | "boolean";
  options?: { value: string; label: string }[];
  numeric?: boolean;
  nullable?: boolean;
  defaultValue?: string;
  table?: boolean;
}

export function catalogFormValues(
  fields: AdminField[],
  values: Record<string, string>,
) {
  return Object.fromEntries(
    fields.map((field) => {
      const value = (values[field.key] ?? "").trim();
      return [
        field.key,
        field.nullable &&
        (value === "" || (field.type === "select" && value === "none"))
          ? null
          : field.type === "boolean"
            ? value === "true"
            : field.type === "number" || field.numeric
              ? value === ""
                ? NaN
                : Number(value)
              : value,
      ];
    }),
  );
}
