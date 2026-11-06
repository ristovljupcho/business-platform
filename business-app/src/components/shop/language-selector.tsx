"use client";

import Image from "next/image";
import { useRef } from "react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/provider";
import { languages } from "@/lib/i18n/messages";

export function LanguageSelector() {
  const { language, setLanguage, t } = useI18n();
  const triggerRef = useRef<HTMLButtonElement>(null);
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          className="flex size-8 shrink-0 items-center justify-center border-0 bg-transparent p-0"
          aria-label={t("Change language")}
          title={t("Change language")}
        >
          <Image
            src={`/flags/${language}.svg`}
            width={24}
            height={16}
            alt=""
            aria-hidden="true"
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="min-w-44"
        aria-label={t("Language")}
      >
        {languages.map((item) => (
          <DropdownMenuItem
            key={item.code}
            onSelect={async () => {
              await setLanguage(item.code);
              triggerRef.current?.focus();
            }}
            aria-current={language === item.code ? "true" : undefined}
          >
            <Image
              src={`/flags/${item.code}.svg`}
              width={24}
              height={16}
              alt=""
              aria-hidden="true"
            />
            <span lang={item.code}>{item.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
