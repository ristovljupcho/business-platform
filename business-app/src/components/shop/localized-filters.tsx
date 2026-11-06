"use client";

import { Filters, type FiltersProps } from "@/components/reui/filters/filters";
import type { FilterField } from "@/components/reui/filters/filters-types";
import { useI18n } from "@/lib/i18n/provider";
import { macedonianFilterLabels } from "@/lib/i18n/reui";

export function LocalizedFilters(props: FiltersProps) {
  const { t, language } = useI18n();
  function localize(fields: FilterField[]): FilterField[] {
    return fields.map((field) => ({
      ...field,
      label: t(field.label),
      options: field.options?.map((option) => ({
        ...option,
        label: t(option.label),
      })),
      fields: field.fields ? localize(field.fields) : undefined,
      operators: Array.isArray(field.operators)
        ? field.operators.map((operator) => ({
            ...operator,
            label: t(operator.label),
          }))
        : field.operators,
    }));
  }
  return (
    <Filters
      {...props}
      fields={localize(props.fields)}
      labels={language === "mk" ? macedonianFilterLabels : undefined}
    />
  );
}
